import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(__dirname, '..');
const cliPath = path.join(pkgRoot, 'bin', 'exbrain.mjs');

function runCli(args, cwd, extraEnv = {}) {
  const env = { ...process.env };
  delete env.EXBRAIN_HOME;
  Object.assign(env, extraEnv);
  try {
    const stdout = execFileSync(process.execPath, [cliPath, ...args], {
      cwd,
      encoding: 'utf8',
      env,
    });
    return { code: 0, stdout, stderr: '' };
  } catch (err) {
    return {
      code: err.status ?? 1,
      stdout: err.stdout ? err.stdout.toString('utf8') : '',
      stderr: err.stderr ? err.stderr.toString('utf8') : '',
    };
  }
}

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function initGitRepo(dir) {
  execFileSync('git', ['init'], { cwd: dir, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.name', 'Test User'], { cwd: dir, stdio: 'ignore' });
  fs.writeFileSync(path.join(dir, 'README.md'), '# Sample\n', 'utf8');
  execFileSync('git', ['add', '.'], { cwd: dir, stdio: 'ignore' });
  execFileSync('git', ['commit', '-m', 'init'], { cwd: dir, stdio: 'ignore' });
  return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
}

test('init scaffolds visible wiki/raw layout and new project passes lint cleanly', () => {
  const tmp = makeTempDir('exbrain-init-');
  const vault = path.join(tmp, 'brain');
  const repo = path.join(tmp, 'sample-app');
  fs.mkdirSync(repo, { recursive: true });
  const rev = initGitRepo(repo);

  const initRes = runCli(['init', vault], tmp, { EXBRAIN_TODAY: '2026-12-01' });
  assert.equal(initRes.code, 0);
  assert.ok(fs.existsSync(path.join(vault, 'wiki', 'index.md')));
  assert.ok(fs.existsSync(path.join(vault, 'wiki', 'hot.md')));
  assert.ok(fs.existsSync(path.join(vault, 'wiki', 'log.md')));
  assert.ok(fs.existsSync(path.join(vault, 'raw')));
  assert.equal(fs.existsSync(path.join(vault, '.memory')), false);

  const newRes = runCli(['new', 'sample-app', '--path', repo], vault, { EXBRAIN_TODAY: '2026-12-01' });
  assert.equal(newRes.code, 0);
  assert.match(newRes.stdout, new RegExp(`rev: ${rev}`));

  const lintRes = runCli(['lint', '--json'], vault, { EXBRAIN_TODAY: '2026-12-01' });
  assert.equal(lintRes.code, 0);
  const parsed = JSON.parse(lintRes.stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.summary.errors, 0);
  assert.equal(parsed.summary.warnings, 0);

  fs.rmSync(tmp, { recursive: true, force: true });
});

test('init --local creates .exbrain without overwriting existing repo files', () => {
  const tmp = makeTempDir('exbrain-local-');
  const readme = path.join(tmp, 'README.md');
  fs.writeFileSync(readme, '# App\n', 'utf8');

  const res = runCli(['init', '--local'], tmp, { EXBRAIN_TODAY: '2026-12-01' });
  assert.equal(res.code, 0);
  assert.ok(fs.existsSync(path.join(tmp, '.exbrain', 'wiki', 'index.md')));
  assert.equal(fs.readFileSync(readme, 'utf8'), '# App\n');

  fs.rmSync(tmp, { recursive: true, force: true });
});

test('lint catches drift, expired reviews, broken links, orphans, ADR violations, hot.md expiry, and secrets', () => {
  const tmp = makeTempDir('exbrain-lint-');
  const vault = path.join(tmp, 'brain');
  const repo = path.join(tmp, 'demo-repo');
  fs.mkdirSync(repo, { recursive: true });
  initGitRepo(repo);

  runCli(['init', vault], tmp, { EXBRAIN_TODAY: '2026-10-01' });
  runCli(['new', 'demo-repo', '--path', repo], vault, { EXBRAIN_TODAY: '2026-10-01' });

  // Advance repo commit -> triggers DRIFT_DETECTED
  fs.writeFileSync(path.join(repo, 'app.js'), 'console.log(1);\n', 'utf8');
  execFileSync('git', ['add', '.'], { cwd: repo, stdio: 'ignore' });
  execFileSync('git', ['commit', '-m', 'advance'], { cwd: repo, stdio: 'ignore' });

  // Create orphan + broken link + non-compliant ADR + secret leak
  fs.writeFileSync(
    path.join(vault, 'wiki', 'orphan.md'),
    '---\nlast_verified: 2026-10-01\nsource_revision: "system"\nreview_cadence: 30d\nfreshness_status: fresh\n---\n\nSee [[wiki/does-not-exist.md]]\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(vault, 'wiki', 'demo-repo', 'decisions.md'),
    '---\nlast_verified: 2026-10-01\nsource_revision: "system"\nreview_cadence: 30d\nfreshness_status: fresh\n---\n\n## [ADR-001] Incomplete\n- **ID**: ADR-001\n- **Status**: Superseded without link\n',
    'utf8'
  );
  // Construct fake key dynamically so this test file does not trigger static scanners
  const fakeKey = 'ghp_' + 'A'.repeat(36);
  fs.writeFileSync(
    path.join(vault, 'wiki', 'demo-repo', 'bugs.md'),
    `---\nlast_verified: 2026-10-01\nsource_revision: "system"\nreview_cadence: 30d\nfreshness_status: fresh\n---\n\nTOKEN=${fakeKey}\n`,
    'utf8'
  );
  fs.appendFileSync(
    path.join(vault, 'wiki', 'hot.md'),
    '\n| `[ACTIVE]` | **demo-repo** | Rotate key | bugs.md | **2026-10-15** |\n',
    'utf8'
  );

  // Run lint with --fix in December -> catches everything & blocks exit code 1 because of secret
  const lintRes = runCli(['lint', '--fix', '--json'], vault, { EXBRAIN_TODAY: '2026-12-01' });
  assert.equal(lintRes.code, 1);
  const report = JSON.parse(lintRes.stdout);
  const codes = new Set(report.findings.map((f) => f.code));

  assert.ok(codes.has('DRIFT_DETECTED'));
  assert.ok(codes.has('EXPIRED_REVIEW_DUE'));
  assert.ok(codes.has('BROKEN_LINK'));
  assert.ok(codes.has('ORPHAN_PAGE'));
  assert.ok(codes.has('ADR_NON_COMPLIANT'));
  assert.ok(codes.has('ADR_MISSING_SUPERSEDE_LINK'));
  assert.ok(codes.has('HOT_ITEM_EXPIRED'));
  assert.ok(codes.has('SECRET_LEAK'));

  // Verify --fix updated hot.md [ACTIVE] -> [EXPIRED] and frontmatter freshness_status
  const hotAfter = fs.readFileSync(path.join(vault, 'wiki', 'hot.md'), 'utf8');
  assert.match(hotAfter, /\| `\[EXPIRED\]` \| \*\*demo-repo\*\*/);
  const stackAfter = fs.readFileSync(path.join(vault, 'wiki', 'demo-repo', 'stack.md'), 'utf8');
  assert.match(stackAfter, /freshness_status: stale_code_drift/);

  fs.rmSync(tmp, { recursive: true, force: true });
});

test('fold archives older log.md entries cleanly and query ranks invariants first', () => {
  const tmp = makeTempDir('exbrain-fold-');
  const vault = path.join(tmp, 'brain');
  runCli(['init', vault], tmp, { EXBRAIN_TODAY: '2026-12-01' });
  runCli(['new', 'alpha'], vault, { EXBRAIN_TODAY: '2026-12-01' });

  const logPath = path.join(vault, 'wiki', 'log.md');
  fs.appendFileSync(
    logPath,
    '\n## [2026-12-02] ingest | Second\n- **Details**: Entry 2\n\n## [2026-12-03] ingest | Third\n- **Details**: Entry 3\n',
    'utf8'
  );

  const foldRes = runCli(['fold', '--keep', '2'], vault, { EXBRAIN_TODAY: '2026-12-03' });
  assert.equal(foldRes.code, 0);
  assert.ok(fs.existsSync(path.join(vault, 'wiki', 'archive', 'log-archive.md')));
  const keptLog = fs.readFileSync(logPath, 'utf8');
  assert.doesNotMatch(keptLog, /Initial EX Brain Setup/);
  assert.match(keptLog, /Third/);

  // Verify archive page is linked cleanly (no orphan warning from fold)
  const lintRes = runCli(['lint', '--json'], vault, { EXBRAIN_TODAY: '2026-12-03' });
  const report = JSON.parse(lintRes.stdout);
  assert.equal(report.findings.some((f) => f.code === 'ORPHAN_PAGE'), false);

  // Query ranks invariants higher than retired
  fs.appendFileSync(path.join(vault, 'wiki', 'alpha', 'invariants.md'), '\nUniqueTokenAlpha must hold.\n', 'utf8');
  fs.writeFileSync(
    path.join(vault, 'wiki', 'retired', 'old.md'),
    '---\nlast_verified: 2026-12-01\nsource_revision: "system"\nreview_cadence: 60d\nfreshness_status: fresh\n---\n\nUniqueTokenAlpha legacy.\n',
    'utf8'
  );
  const queryRes = runCli(['query', 'UniqueTokenAlpha', '--json'], vault);
  assert.equal(queryRes.code, 0);
  const qData = JSON.parse(queryRes.stdout);
  assert.equal(qData.results[0].file, 'wiki/alpha/invariants.md');

  fs.rmSync(tmp, { recursive: true, force: true });
});

test('bundled examples/demo-vault passes strict lint cleanly', () => {
  const demoVault = path.join(pkgRoot, 'examples', 'demo-vault');
  const lintRes = runCli(['lint', '--strict', '--json'], demoVault, { EXBRAIN_TODAY: '2026-12-09' });
  assert.equal(lintRes.code, 0, lintRes.stdout);
  const report = JSON.parse(lintRes.stdout);
  assert.equal(report.ok, true);
  assert.equal(report.summary.errors, 0);
  assert.equal(report.summary.warnings, 0);
});

test('EXBRAIN_HOME resolves central vault from outside directories while local vaults take precedence', () => {
  const tmp = makeTempDir('exbrain-home-');
  const homeVault = path.join(tmp, 'central-brain');
  const outsideDir = path.join(tmp, 'random-dir');
  const localRepo = path.join(tmp, 'local-repo');
  fs.mkdirSync(outsideDir, { recursive: true });
  fs.mkdirSync(localRepo, { recursive: true });

  runCli(['init', homeVault], tmp, { EXBRAIN_TODAY: '2026-12-09' });
  runCli(['new', 'central-app'], homeVault, { EXBRAIN_TODAY: '2026-12-09' });
  runCli(['init', '--local'], localRepo, { EXBRAIN_TODAY: '2026-12-09' });
  runCli(['new', 'local-app'], localRepo, { EXBRAIN_TODAY: '2026-12-09' });

  // Outside any vault: EXBRAIN_HOME resolves central-brain
  const qHome = runCli(['query', 'central-app', '--json'], outsideDir, { EXBRAIN_HOME: homeVault });
  assert.equal(qHome.code, 0);
  assert.ok(JSON.parse(qHome.stdout).results.some((r) => r.file.includes('central-app')));

  // Inside repo with .exbrain: local vault takes precedence over EXBRAIN_HOME
  const qLocal = runCli(['query', 'local-app', '--json'], localRepo, { EXBRAIN_HOME: homeVault });
  assert.equal(qLocal.code, 0);
  assert.ok(JSON.parse(qLocal.stdout).results.some((r) => r.file.includes('local-app')));

  fs.rmSync(tmp, { recursive: true, force: true });
});
