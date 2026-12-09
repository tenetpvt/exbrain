import fs from 'node:fs';
import path from 'node:path';
import {
  CORE_PROJECT_FILES,
  CONTROL_FILES,
  addDays,
  extractMarkdownLinks,
  extractWikilinks,
  getGitHead,
  isDatePast,
  isTrackableGitRevision,
  loadConfig,
  parseCadenceDays,
  parseFrontmatter,
  resolveDocLink,
  todayIso,
  updateFrontmatterField,
  walkMarkdown,
} from './vault.mjs';

const REQUIRED_FM_KEYS = ['last_verified', 'source_revision', 'review_cadence', 'freshness_status'];
const ADR_FIELDS = ['ID', 'Date', 'Status', 'Context', 'Decision', 'Alternatives Considered', 'Consequences'];

const SECRET_PATTERNS = [
  { name: 'Google API Key', regex: /AIza[0-9A-Za-z\-_]{35}/g },
  { name: 'GitHub Classic Token', regex: /ghp_[0-9A-Za-z]{36}/g },
  { name: 'GitHub Fine-Grained Token', regex: /github_pat_[0-9A-Za-z_]{22,}/g },
  { name: 'API Secret Key (sk-)', regex: /\bsk-(?:proj-|ant-)?[A-Za-z0-9\-_]{24,}\b/g },
  { name: 'AWS Access Key', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'Private Key Block', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
];

export function runLint(vaultRoot, options = {}) {
  const { fix = false } = options;
  const config = loadConfig(vaultRoot);
  const wikiRoot = path.join(vaultRoot, config.wikiDir);
  const today = todayIso();
  const findings = [];
  const fixedFiles = new Set();

  if (!fs.existsSync(wikiRoot)) {
    return {
      ok: false,
      summary: { filesScanned: 0, errors: 1, warnings: 0, fixed: 0, secrets: 0 },
      findings: [{ severity: 'error', code: 'MISSING_WIKI', file: config.wikiDir, message: `Wiki directory '${config.wikiDir}' does not exist.` }],
      exitCode: 1,
    };
  }

  // Cache live git heads once per configured project
  const liveHeads = new Map();
  for (const [proj, repoPath] of Object.entries(config.projects || {})) {
    liveHeads.set(proj, { repoPath, head: getGitHead(repoPath) });
  }

  const mdFiles = walkMarkdown(wikiRoot);
  const inboundLinks = new Set();

  // Collect inbound links from root AGENTS.md if present
  const agentsPath = path.join(vaultRoot, 'AGENTS.md');
  if (fs.existsSync(agentsPath)) {
    const agentsText = fs.readFileSync(agentsPath, 'utf8');
    scanSecrets(agentsText, 'AGENTS.md', findings);
    for (const target of [...extractWikilinks(agentsText), ...extractMarkdownLinks(agentsText)]) {
      const resolved = resolveDocLink(target, agentsPath, vaultRoot, wikiRoot);
      if (resolved) inboundLinks.add(resolved);
    }
  }

  const nonProjects = new Set(config.nonProjectDirs || []);
  const projectDirs = new Set();

  for (const file of mdFiles) {
    const relFromVault = path.relative(vaultRoot, file).replace(/\\/g, '/');
    const relFromWiki = path.relative(wikiRoot, file).replace(/\\/g, '/');
    const topSegment = relFromWiki.includes('/') ? relFromWiki.split('/')[0] : null;
    if (topSegment && !nonProjects.has(topSegment)) {
      projectDirs.add(topSegment);
    }

    let content = fs.readFileSync(file, 'utf8');

    // 1. Secret sanitization scan
    scanSecrets(content, relFromVault, findings);

    // 2. Frontmatter validation, review cadence & git drift
    const fm = parseFrontmatter(content);
    if (!fm.data) {
      findings.push({
        severity: 'error',
        code: 'MISSING_FRONTMATTER',
        file: relFromVault,
        message: 'Missing YAML frontmatter block.',
      });
    } else {
      const missingKeys = REQUIRED_FM_KEYS.filter((k) => !(k in fm.data) || !fm.data[k]);
      if (missingKeys.length > 0) {
        findings.push({
          severity: 'error',
          code: 'INCOMPLETE_FRONTMATTER',
          file: relFromVault,
          message: `Missing frontmatter field(s): ${missingKeys.join(', ')}.`,
        });
      }

      let expectedStatus = 'fresh';
      const cadenceDays = parseCadenceDays(fm.data.review_cadence);
      if (cadenceDays !== null && /^\d{4}-\d{2}-\d{2}$/.test(fm.data.last_verified || '')) {
        const dueOn = addDays(fm.data.last_verified, cadenceDays);
        if (today > dueOn) {
          expectedStatus = 'review_due';
          findings.push({
            severity: 'warn',
            code: 'EXPIRED_REVIEW_DUE',
            file: relFromVault,
            message: `Review overdue since ${dueOn} (last_verified: ${fm.data.last_verified}, cadence: ${fm.data.review_cadence}).`,
          });
        }
      }

      if (topSegment && liveHeads.has(topSegment)) {
        const { head } = liveHeads.get(topSegment);
        const docRev = fm.data.source_revision;
        if (head && isTrackableGitRevision(docRev) && head !== docRev) {
          expectedStatus = 'stale_code_drift';
          findings.push({
            severity: 'warn',
            code: 'DRIFT_DETECTED',
            file: relFromVault,
            message: `Git HEAD is '${head}' but page records source_revision '${docRev}'.`,
          });
        }
      }

      if (fix && fm.data.freshness_status && fm.data.freshness_status !== expectedStatus) {
        content = updateFrontmatterField(content, 'freshness_status', expectedStatus);
        fs.writeFileSync(file, content, 'utf8');
        fixedFiles.add(relFromVault);
      }
    }

    // 3. Wikilinks & Markdown links resolution
    for (const target of [...extractWikilinks(content), ...extractMarkdownLinks(content)]) {
      const resolved = resolveDocLink(target, file, vaultRoot, wikiRoot);
      if (!resolved) {
        findings.push({
          severity: 'error',
          code: 'BROKEN_LINK',
          file: relFromVault,
          message: `Unresolved link target '[[${target}]]'.`,
        });
      } else {
        inboundLinks.add(resolved);
      }
    }

    // 4. ADR 7-field compliance in decisions.md
    if (path.basename(file) === 'decisions.md') {
      checkAdrs(content, relFromVault, findings);
    }
  }

  // 5. Core 7-page integrity for projects
  const allProjects = new Set([...projectDirs, ...Object.keys(config.projects || {})]);
  for (const proj of [...allProjects].sort()) {
    if (nonProjects.has(proj)) continue;
    const projDir = path.join(wikiRoot, proj);
    for (const coreFile of CORE_PROJECT_FILES) {
      if (!fs.existsSync(path.join(projDir, coreFile))) {
        findings.push({
          severity: 'warn',
          code: 'MISSING_CORE_PAGE',
          file: `${config.wikiDir}/${proj}/${coreFile}`,
          message: `Project '${proj}' is missing required core page '${coreFile}'.`,
        });
      }
    }
  }

  // 6. Orphan page detection
  for (const file of mdFiles) {
    const base = path.basename(file);
    if (CONTROL_FILES.has(base)) continue;
    if (!inboundLinks.has(path.normalize(file))) {
      findings.push({
        severity: 'warn',
        code: 'ORPHAN_PAGE',
        file: path.relative(vaultRoot, file).replace(/\\/g, '/'),
        message: 'Page has no inbound links from index.md or other wiki docs.',
      });
    }
  }

  // 7. hot.md expiry audit
  const hotPath = path.join(wikiRoot, 'hot.md');
  let hotStats = { active: 0, blocked: 0, expired: 0, resolved: 0, overdue: 0 };
  if (fs.existsSync(hotPath)) {
    hotStats = auditHotDashboard(hotPath, path.relative(vaultRoot, hotPath).replace(/\\/g, '/'), today, fix, findings, fixedFiles);
  }

  const secretsCount = findings.filter((f) => f.code === 'SECRET_LEAK').length;
  const errorsCount = findings.filter((f) => f.severity === 'error').length;
  const warningsCount = findings.filter((f) => f.severity === 'warn').length;
  const driftedCount = new Set(findings.filter((f) => f.code === 'DRIFT_DETECTED').map((f) => f.file.split('/')[1])).size;

  const exitCode = secretsCount > 0 || (options.strict && (errorsCount > 0 || warningsCount > 0)) ? 1 : 0;

  return {
    ok: errorsCount === 0 && warningsCount === 0,
    summary: {
      today,
      filesScanned: mdFiles.length,
      projectsChecked: allProjects.size,
      driftedProjects: driftedCount,
      hot: hotStats,
      errors: errorsCount,
      warnings: warningsCount,
      secrets: secretsCount,
      fixedFiles: fixedFiles.size,
    },
    findings,
    exitCode,
  };
}

function scanSecrets(content, relFile, findings) {
  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    for (const { name, regex } of SECRET_PATTERNS) {
      regex.lastIndex = 0;
      if (regex.test(line)) {
        findings.push({
          severity: 'error',
          code: 'SECRET_LEAK',
          file: `${relFile}:${idx + 1}`,
          message: `Potential exposed ${name} detected. Redact secret and store only key name.`,
        });
      }
    }
  });
}

function checkAdrs(content, relFile, findings) {
  const blocks = content.split(/^##\s+/m).slice(1);
  for (const block of blocks) {
    const heading = block.split(/\r?\n/)[0].trim();
    if (!heading.includes('ADR-')) continue;
    const missing = ADR_FIELDS.filter((field) => !new RegExp(`\\*\\*${field}\\*\\*:`).test(block));
    if (missing.length > 0) {
      findings.push({
        severity: 'warn',
        code: 'ADR_NON_COMPLIANT',
        file: relFile,
        message: `ADR '${heading}' missing field(s): ${missing.join(', ')}.`,
      });
    }
    const statusMatch = block.match(/\*\*Status\*\*:\s*([^\r\n]+)/);
    if (statusMatch && /superseded/i.test(statusMatch[1]) && !/(\[\[|\[ADR-)/i.test(statusMatch[1])) {
      findings.push({
        severity: 'warn',
        code: 'ADR_MISSING_SUPERSEDE_LINK',
        file: relFile,
        message: `Superseded ADR '${heading}' does not link to successor ADR or retired note.`,
      });
    }
  }
}

function auditHotDashboard(hotPath, relFile, today, fix, findings, fixedFiles) {
  const orig = fs.readFileSync(hotPath, 'utf8');
  const eol = orig.includes('\r\n') ? '\r\n' : '\n';
  const lines = orig.split(/\r?\n/);
  const stats = { active: 0, blocked: 0, expired: 0, resolved: 0, overdue: 0 };
  let mutated = false;

  const updatedLines = lines.map((line, idx) => {
    const statusMatch = line.match(/^\|\s*`\[(ACTIVE|IN-FLIGHT|BLOCKED|RESOLVED|EXPIRED)\]`\s*\|/);
    if (!statusMatch) return line;
    const status = statusMatch[1];
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    const dateCell = cells[cells.length - 1] || '';
    const dateMatch = dateCell.match(/(\d{4}-\d{2}-\d{2})/);
    const projectCell = (cells[1] || 'Unknown').replace(/\*\*/g, '');

    if (status === 'RESOLVED') stats.resolved++;
    else if (status === 'EXPIRED') stats.expired++;
    else if (status === 'BLOCKED') stats.blocked++;
    else stats.active++;

    if (dateMatch && isDatePast(dateMatch[1], today) && ['ACTIVE', 'IN-FLIGHT', 'BLOCKED'].includes(status)) {
      stats.overdue++;
      findings.push({
        severity: 'warn',
        code: 'HOT_ITEM_EXPIRED',
        file: `${relFile}:${idx + 1}`,
        message: `[${status}] item for '${projectCell}' expired on ${dateMatch[1]}.`,
      });
      if (fix && (status === 'ACTIVE' || status === 'IN-FLIGHT')) {
        mutated = true;
        stats.active--;
        stats.expired++;
        return line.replace(`\`[${status}]\``, '`[EXPIRED]`');
      }
    }
    return line;
  });

  if (fix && mutated) {
    fs.writeFileSync(hotPath, updatedLines.join(eol), 'utf8');
    fixedFiles.add(relFile);
  }
  return stats;
}
