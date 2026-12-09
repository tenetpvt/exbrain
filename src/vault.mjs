import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const CORE_PROJECT_FILES = [
  'project.md',
  'interfaces.md',
  'invariants.md',
  'stack.md',
  'patterns.md',
  'decisions.md',
  'bugs.md',
];

export const CONTROL_FILES = new Set(['index.md', 'hot.md', 'log.md']);

export function todayIso() {
  if (process.env.EXBRAIN_TODAY && /^\d{4}-\d{2}-\d{2}$/.test(process.env.EXBRAIN_TODAY)) {
    return process.env.EXBRAIN_TODAY;
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function detectVaultAt(dir) {
  if (fs.existsSync(path.join(dir, 'exbrain.config.json'))) return dir;
  const localBrain = path.join(dir, '.exbrain');
  if (fs.existsSync(path.join(localBrain, 'exbrain.config.json'))) return localBrain;
  if (fs.existsSync(path.join(dir, 'AGENTS.md')) && fs.existsSync(path.join(dir, 'wiki'))) {
    return dir;
  }
  return null;
}

export function findVaultRoot(startDir = process.cwd()) {
  let dir = path.resolve(startDir);
  while (true) {
    const found = detectVaultAt(dir);
    if (found) return found;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  if (process.env.EXBRAIN_HOME) {
    return detectVaultAt(path.resolve(process.env.EXBRAIN_HOME));
  }
  return null;
}

export function loadConfig(vaultRoot) {
  const defaults = {
    version: 2,
    wikiDir: 'wiki',
    rawDir: 'raw',
    nonProjectDirs: ['shared', 'retired', 'archive'],
    projects: {},
  };
  const cfgPath = path.join(vaultRoot, 'exbrain.config.json');
  if (!fs.existsSync(cfgPath)) return defaults;
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return { ...defaults, ...parsed, projects: parsed.projects || {} };
}

export function saveConfig(vaultRoot, config) {
  const cfgPath = path.join(vaultRoot, 'exbrain.config.json');
  fs.writeFileSync(cfgPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
}

export function walkMarkdown(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkMarkdown(full, results);
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(full);
    }
  }
  return results.sort();
}

export function parseFrontmatter(content) {
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) {
    return { data: null, body: content, rawBlock: null, eol };
  }
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.slice(0, colonIdx).trim();
    let val = trimmed.slice(colonIdx + 1).trim();
    // Strip trailing inline YAML comment when outside quotes
    if ((val.startsWith('"') && val.includes('"', 1)) || (val.startsWith("'") && val.includes("'", 1))) {
      const quote = val[0];
      const endQuote = val.indexOf(quote, 1);
      val = val.slice(1, endQuote);
    } else {
      const hashIdx = val.indexOf(' #');
      if (hashIdx !== -1) val = val.slice(0, hashIdx).trim();
    }
    data[key] = val;
  }
  return {
    data,
    body: content.slice(match[0].length),
    rawBlock: match[0],
    eol,
  };
}

export function updateFrontmatterField(content, key, value) {
  const parsed = parseFrontmatter(content);
  if (!parsed.data) return content;
  const lines = parsed.rawBlock.split(/\r?\n/);
  const updated = lines.map((line) => {
    if (new RegExp(`^${key}\\s*:`).test(line.trim())) {
      return `${key}: ${value}`;
    }
    return line;
  });
  return updated.join(parsed.eol) + parsed.body;
}

export function parseCadenceDays(cadence) {
  if (!cadence || cadence === 'continuous') return null;
  const m = String(cadence).trim().match(/^(\d+)d$/i);
  return m ? Number(m[1]) : null;
}

export function isDatePast(dateStr, todayStr) {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr) && dateStr < todayStr;
}

export function addDays(isoDate, days) {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function isTrackableGitRevision(rev) {
  if (!rev) return false;
  const lower = rev.toLowerCase();
  if (['system', 'cross-project', 'local', 'none'].includes(lower)) return false;
  if (lower.startsWith('doc-')) return false;
  return true;
}

export function getGitHead(repoPath) {
  if (!repoPath || !fs.existsSync(repoPath)) return null;
  try {
    const out = execFileSync('git', ['-C', repoPath, 'rev-parse', '--short', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out.trim() || null;
  } catch {
    return null;
  }
}

export function stripCodeForLinks(content) {
  return content
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`\r\n]*`/g, '');
}

export function extractWikilinks(content) {
  const cleaned = stripCodeForLinks(content);
  const links = [];
  for (const m of cleaned.matchAll(/\[\[([^\]]+)\]\]/g)) {
    const raw = m[1].replace(/\\\|/g, '|');
    const targetWithAnchor = raw.split('|')[0].trim();
    const target = targetWithAnchor.split('#')[0].trim();
    if (!target || target.includes('*') || /^<.*>$/.test(target)) continue;
    links.push(target);
  }
  return links;
}

export function extractMarkdownLinks(content) {
  const cleaned = stripCodeForLinks(content);
  const links = [];
  for (const m of cleaned.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const targetWithAnchor = m[1].trim();
    if (/^(https?:|mailto:|#)/i.test(targetWithAnchor)) continue;
    const target = targetWithAnchor.split('#')[0].trim();
    if (target) links.push(target);
  }
  return links;
}

export function resolveDocLink(target, sourceFile, vaultRoot, wikiRoot) {
  let cleanTarget = target.replace(/\\/g, '/').replace(/^file:\/\/\/?/, '');
  try {
    cleanTarget = decodeURIComponent(cleanTarget);
  } catch {
    // Keep original string if malformed percent-encoding
  }
  const bases = [vaultRoot, wikiRoot, path.dirname(sourceFile)];
  for (const base of bases) {
    const candidates = [
      path.resolve(base, cleanTarget),
      path.resolve(base, `${cleanTarget}.md`),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return path.normalize(candidate);
      }
    }
  }
  return null;
}
