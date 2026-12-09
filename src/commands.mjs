import fs from 'node:fs';
import path from 'node:path';
import {
  CORE_PROJECT_FILES,
  getGitHead,
  loadConfig,
  parseFrontmatter,
  saveConfig,
  todayIso,
  walkMarkdown,
} from './vault.mjs';
import { runLint } from './lint.mjs';

function renderTemplate(templatePath, vars) {
  let content = fs.readFileSync(templatePath, 'utf8');
  for (const [k, v] of Object.entries(vars)) {
    content = content.replaceAll(`{{${k}}}`, v);
  }
  return content;
}

function getFlag(args, name) {
  const idx = args.indexOf(name);
  if (idx === -1 || idx + 1 >= args.length) return null;
  return args[idx + 1];
}

export function cmdStatus(vaultRoot, args) {
  const config = loadConfig(vaultRoot);
  const wikiRoot = path.join(vaultRoot, config.wikiDir);
  const lint = runLint(vaultRoot, { fix: false });
  const json = args.includes('--json');

  const projectRows = [];
  for (const [proj, repoPath] of Object.entries(config.projects || {})) {
    const projMd = path.join(wikiRoot, proj, 'project.md');
    let recordedRev = 'missing';
    if (fs.existsSync(projMd)) {
      const fm = parseFrontmatter(fs.readFileSync(projMd, 'utf8'));
      recordedRev = fm.data?.source_revision || 'unknown';
    }
    const liveRev = getGitHead(repoPath);
    let state = 'NO_REPO';
    if (liveRev) state = liveRev === recordedRev ? 'FRESH' : 'DRIFT';
    projectRows.push({ project: proj, recordedRev, liveRev: liveRev || 'n/a', state });
  }

  if (json) {
    console.log(JSON.stringify({ summary: lint.summary, projects: projectRows }, null, 2));
    return 0;
  }

  console.log(`EX Brain Status (${lint.summary.today})`);
  console.log(`Vault: ${vaultRoot}`);
  console.log(`Wiki pages: ${lint.summary.filesScanned} | Errors: ${lint.summary.errors} | Warnings: ${lint.summary.warnings}`);
  console.log(`hot.md -> Active: ${lint.summary.hot.active}, Blocked: ${lint.summary.hot.blocked}, Expired: ${lint.summary.hot.expired}, Overdue now: ${lint.summary.hot.overdue}, Resolved: ${lint.summary.hot.resolved}\n`);

  if (projectRows.length > 0) {
    console.log('Tracked Projects (Wiki Rev vs Live Git HEAD):');
    for (const row of projectRows) {
      const badge = row.state === 'FRESH' ? '[OK]   ' : row.state === 'DRIFT' ? '[DRIFT]' : '[N/A]  ';
      console.log(`  ${badge} ${row.project.padEnd(42)} wiki=${row.recordedRev.padEnd(10)} live=${row.liveRev}`);
    }
  }
  return 0;
}

export function cmdInit(args, pkgRoot) {
  const isLocal = args.includes('--local');
  const force = args.includes('--force');
  const withObsidian = args.includes('--obsidian');
  const positional = args.filter((a) => !a.startsWith('-'));
  const targetDir = path.resolve(positional[0] || process.cwd());
  const brainRoot = isLocal ? path.join(targetDir, '.exbrain') : targetDir;
  const wikiDir = 'wiki';
  const rawDir = 'raw';
  const date = todayIso();

  const dirs = [
    brainRoot,
    path.join(brainRoot, wikiDir),
    path.join(brainRoot, wikiDir, 'shared'),
    path.join(brainRoot, wikiDir, 'retired'),
    path.join(brainRoot, rawDir),
  ];
  for (const d of dirs) fs.mkdirSync(d, { recursive: true });

  const vars = { DATE: date, WIKI_DIR: wikiDir, RAW_DIR: rawDir };
  const writes = [
    [path.join(pkgRoot, 'templates', 'wiki', 'index.md'), path.join(brainRoot, wikiDir, 'index.md')],
    [path.join(pkgRoot, 'templates', 'wiki', 'hot.md'), path.join(brainRoot, wikiDir, 'hot.md')],
    [path.join(pkgRoot, 'templates', 'wiki', 'log.md'), path.join(brainRoot, wikiDir, 'log.md')],
    [path.join(pkgRoot, 'templates', 'wiki', 'retired-index.md'), path.join(brainRoot, wikiDir, 'retired', 'index.md')],
  ];

  let created = 0;
  for (const [src, dest] of writes) {
    if (!fs.existsSync(dest) || force) {
      fs.writeFileSync(dest, renderTemplate(src, vars), 'utf8');
      created++;
    }
  }

  const cfgPath = path.join(brainRoot, 'exbrain.config.json');
  if (!fs.existsSync(cfgPath) || force) {
    saveConfig(brainRoot, {
      version: 2,
      wikiDir,
      rawDir,
      nonProjectDirs: ['shared', 'retired', 'archive'],
      projects: {},
    });
    created++;
  }

  const agentsSrc = path.join(pkgRoot, 'AGENTS.md');
  const agentsDest = path.join(brainRoot, 'AGENTS.md');
  if (fs.existsSync(agentsSrc) && (!fs.existsSync(agentsDest) || force)) {
    fs.copyFileSync(agentsSrc, agentsDest);
    created++;
  }

  if (withObsidian) {
    const obsDir = path.join(brainRoot, '.obsidian');
    fs.mkdirSync(obsDir, { recursive: true });
    const appJson = path.join(obsDir, 'app.json');
    if (!fs.existsSync(appJson)) fs.writeFileSync(appJson, '{}\n', 'utf8');
  }

  console.log(`Initialized EX Brain at ${brainRoot} (${created} files created, zero plugins required).`);
  console.log(`Next: run 'exbrain new <project> --path <repo-dir>' or 'exbrain lint'.`);
  return 0;
}

export function cmdNew(vaultRoot, args, pkgRoot) {
  const positional = args.filter((a, i) => !a.startsWith('-') && args[i - 1] !== '--path');
  const projectName = positional[0];
  if (!projectName) {
    console.error('Usage: exbrain new <project-name> [--path <repo-path>]');
    return 1;
  }

  const repoPath = getFlag(args, '--path') || `<path-to-${projectName}>`;
  const config = loadConfig(vaultRoot);
  const wikiRoot = path.join(vaultRoot, config.wikiDir);
  const projDir = path.join(wikiRoot, projectName);
  const rawProjDir = path.join(vaultRoot, config.rawDir, projectName);
  const date = todayIso();
  const rev = repoPath.startsWith('<') ? 'initial' : getGitHead(repoPath) || 'initial';

  fs.mkdirSync(projDir, { recursive: true });
  fs.mkdirSync(rawProjDir, { recursive: true });
  const gitkeep = path.join(rawProjDir, '.gitkeep');
  if (!fs.existsSync(gitkeep)) fs.writeFileSync(gitkeep, '', 'utf8');

  const vars = {
    PROJECT: projectName,
    DATE: date,
    REVISION: rev,
    REPO_PATH: repoPath,
    WIKI_DIR: config.wikiDir,
  };

  let created = 0;
  for (const file of CORE_PROJECT_FILES) {
    const dest = path.join(projDir, file);
    if (!fs.existsSync(dest)) {
      const tpl = path.join(pkgRoot, 'templates', 'project', file);
      fs.writeFileSync(dest, renderTemplate(tpl, vars), 'utf8');
      created++;
    }
  }

  if (!repoPath.startsWith('<')) {
    config.projects[projectName] = repoPath;
    saveConfig(vaultRoot, config);
  }

  // Register project in wiki/index.md if not already indexed
  const indexPath = path.join(wikiRoot, 'index.md');
  if (fs.existsSync(indexPath)) {
    const indexText = fs.readFileSync(indexPath, 'utf8');
    if (!indexText.includes(`${config.wikiDir}/${projectName}/project.md`)) {
      const eol = indexText.includes('\r\n') ? '\r\n' : '\n';
      const rows = CORE_PROJECT_FILES.map(
        (f) => `| [[${config.wikiDir}/${projectName}/${f}\\|${projectName}/${f}]] | Core ${f.replace('.md', '')} documentation | ${date} | \`${rev}\` | 30d | \`fresh\` |`
      ).join(eol);
      const section = [
        '',
        `### ${projectName}`,
        `*Git Ref*: \`${rev}\``,
        '',
        '| Document | One-Line Summary | Last Verified | Source Revision | Cadence | Status |',
        '| :--- | :--- | :--- | :--- | :--- | :--- |',
        rows,
        '',
      ].join(eol);
      fs.writeFileSync(indexPath, indexText.trimEnd() + eol + section, 'utf8');
    }
  }

  console.log(`Created ${created} core page(s) for '${projectName}' in ${config.wikiDir}/${projectName}/ (rev: ${rev}).`);
  return 0;
}

export function cmdQuery(vaultRoot, args) {
  const json = args.includes('--json');
  const projectFilter = getFlag(args, '--project');
  const terms = args.filter((a, i) => !a.startsWith('-') && args[i - 1] !== '--project');
  const query = terms.join(' ').trim().toLowerCase();

  if (!query) {
    console.error('Usage: exbrain query <search-term> [--project <name>] [--json]');
    return 1;
  }

  const config = loadConfig(vaultRoot);
  const wikiRoot = path.join(vaultRoot, config.wikiDir);
  const files = walkMarkdown(wikiRoot);

  const priority = (file) => {
    const base = path.basename(file);
    if (base === 'invariants.md') return 1;
    if (base === 'project.md') return 2;
    if (base === 'hot.md') return 3;
    if (file.includes(`${path.sep}shared${path.sep}`)) return 4;
    if (base === 'interfaces.md') return 5;
    if (base === 'decisions.md') return 6;
    if (base === 'bugs.md') return 7;
    if (file.includes(`${path.sep}retired${path.sep}`)) return 9;
    return 8;
  };

  const results = [];
  for (const file of files) {
    const rel = path.relative(vaultRoot, file).replace(/\\/g, '/');
    if (projectFilter && !rel.toLowerCase().includes(`/${projectFilter.toLowerCase()}/`)) continue;
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    const matches = [];
    lines.forEach((line, idx) => {
      if (line.toLowerCase().includes(query)) {
        matches.push({ line: idx + 1, text: line.trim() });
      }
    });
    if (matches.length > 0) {
      results.push({ file: rel, priority: priority(file), count: matches.length, matches: matches.slice(0, 5) });
    }
  }

  results.sort((a, b) => a.priority - b.priority || b.count - a.count);

  if (json) {
    console.log(JSON.stringify({ query, totalFiles: results.length, results }, null, 2));
    return 0;
  }

  if (results.length === 0) {
    console.log(`No matches found for '${query}'.`);
    return 0;
  }

  console.log(`Matches for '${query}' (${results.length} files):`);
  for (const res of results.slice(0, 15)) {
    console.log(`\n- ${res.file} (${res.count} hit${res.count > 1 ? 's' : ''})`);
    for (const m of res.matches) {
      console.log(`    L${m.line}: ${m.text.slice(0, 120)}`);
    }
  }
  return 0;
}

export function cmdFold(vaultRoot, args) {
  const keepStr = getFlag(args, '--keep');
  const keep = keepStr ? Number(keepStr) : 25;
  const dryRun = args.includes('--dry-run');
  if (!Number.isInteger(keep) || keep < 1) {
    console.error('--keep must be a positive integer.');
    return 1;
  }

  const config = loadConfig(vaultRoot);
  const wikiRoot = path.join(vaultRoot, config.wikiDir);
  const logPath = path.join(wikiRoot, 'log.md');
  if (!fs.existsSync(logPath)) {
    console.error(`Missing ${config.wikiDir}/log.md`);
    return 1;
  }

  const content = fs.readFileSync(logPath, 'utf8');
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const entryMatches = [...content.matchAll(/^##\s+\[\d{4}-\d{2}-\d{2}\]/gm)];

  if (entryMatches.length <= keep) {
    console.log(`No fold needed (${entryMatches.length} entries <= keep threshold ${keep}).`);
    return 0;
  }

  const splitIdx = entryMatches.length - keep;
  const header = content.slice(0, entryMatches[0].index);
  const archiveCut = entryMatches[splitIdx].index;
  const toArchive = content.slice(entryMatches[0].index, archiveCut).trim();
  const kept = content.slice(archiveCut).trim();

  if (dryRun) {
    console.log(`Dry run: would archive ${splitIdx} older log entries and keep ${keep} latest entries.`);
    return 0;
  }

  const archiveDir = path.join(wikiRoot, 'archive');
  const archivePath = path.join(archiveDir, 'log-archive.md');
  fs.mkdirSync(archiveDir, { recursive: true });
  const date = todayIso();

  if (!fs.existsSync(archivePath)) {
    const archiveHeader = [
      '---',
      `last_verified: ${date}`,
      'source_revision: "system"',
      'review_cadence: continuous',
      'freshness_status: fresh',
      '---',
      '',
      '# EX Brain — Folded Event Log Archive',
      '',
      'Historical log entries archived automatically by `exbrain fold`.',
      '',
      '---',
      '',
    ].join(eol);
    fs.writeFileSync(archivePath, archiveHeader + toArchive + eol, 'utf8');
  } else {
    const existing = fs.readFileSync(archivePath, 'utf8').trimEnd();
    fs.writeFileSync(archivePath, existing + eol + eol + toArchive + eol, 'utf8');
  }

  const archiveLinkNote = `> Older entries (${splitIdx} folded on ${date}) are archived in [[${config.wikiDir}/archive/log-archive.md|archive/log-archive.md]].`;
  const cleanedHeader = header.includes('log-archive.md')
    ? header
    : `${header.trimEnd()}${eol}${eol}${archiveLinkNote}${eol}${eol}---${eol}${eol}`;

  fs.writeFileSync(logPath, cleanedHeader + kept + eol, 'utf8');
  console.log(`Folded ${splitIdx} older entries into ${config.wikiDir}/archive/log-archive.md (kept latest ${keep}).`);
  return 0;
}

export function cmdHooks(vaultRoot, args) {
  const action = args[0];
  if (action !== 'install') {
    console.error('Usage: exbrain hooks install');
    return 1;
  }

  const gitHooksDir = path.join(vaultRoot, '.git', 'hooks');
  if (!fs.existsSync(gitHooksDir)) {
    console.error(`No .git/hooks directory found at ${vaultRoot}. Run 'git init' first.`);
    return 1;
  }

  const preCommitPath = path.join(gitHooksDir, 'pre-commit');
  const script = [
    '#!/bin/sh',
    '# EX Brain auto-lint hook: blocks secret leaks and surfaces code drift/expiry warnings.',
    'if [ -f "bin/exbrain.mjs" ]; then',
    '  node bin/exbrain.mjs lint --quiet',
    'elif command -v exbrain >/dev/null 2>&1; then',
    '  exbrain lint --quiet',
    'fi',
    '',
  ].join('\n');

  fs.writeFileSync(preCommitPath, script, { encoding: 'utf8', mode: 0o755 });
  console.log(`Installed pre-commit hook at ${preCommitPath}.`);
  return 0;
}
