#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findVaultRoot } from '../src/vault.mjs';
import { runLint } from '../src/lint.mjs';
import { cmdFold, cmdHooks, cmdInit, cmdNew, cmdQuery, cmdStatus } from '../src/commands.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(__dirname, '..');

function printHelp() {
  console.log(`exbrain — Zero-dependency Karpathy LLM-Wiki & multi-repo memory CLI

Usage:
  exbrain init [dir] [--local] [--obsidian] [--force]   Scaffold a new EX Brain vault
  exbrain new <project> [--path <repo-dir>]             Create a 7-page project skeleton
  exbrain status [--json]                               Show live git drift & hot.md health
  exbrain lint [--fix] [--strict] [--quiet] [--json]    Verify frontmatter, drift, links, ADRs & secrets
  exbrain query <term> [--project <name>] [--json]      Search invariants, projects & shared concepts
  exbrain fold [--keep 25] [--dry-run]                  Archive older log.md entries
  exbrain hooks install                                 Install git pre-commit auto-lint hook
  exbrain --version | --help                            Show version or help`);
}

function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === '--help' || cmd === '-h') {
    printHelp();
    return 0;
  }

  if (cmd === '--version' || cmd === '-v') {
    const pkg = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'package.json'), 'utf8'));
    console.log(pkg.version);
    return 0;
  }

  if (cmd === 'init') {
    return cmdInit(args.slice(1), pkgRoot);
  }

  const vaultRoot = findVaultRoot(process.cwd());
  if (!vaultRoot) {
    console.error("Not inside an EX Brain vault. Run 'exbrain init' first.");
    return 1;
  }

  const rest = args.slice(1);
  switch (cmd) {
    case 'status':
      return cmdStatus(vaultRoot, rest);
    case 'new':
      return cmdNew(vaultRoot, rest, pkgRoot);
    case 'query':
      return cmdQuery(vaultRoot, rest);
    case 'fold':
      return cmdFold(vaultRoot, rest);
    case 'hooks':
      return cmdHooks(vaultRoot, rest);
    case 'lint': {
      const result = runLint(vaultRoot, {
        fix: rest.includes('--fix'),
        strict: rest.includes('--strict'),
      });
      if (rest.includes('--json')) {
        console.log(JSON.stringify(result, null, 2));
        return result.exitCode;
      }
      const quiet = rest.includes('--quiet');
      if (!quiet || result.findings.length > 0) {
        const s = result.summary;
        console.log(
          `EX Brain Lint (${s.today}): ${s.filesScanned} files, ${s.errors} error(s), ${s.warnings} warning(s), ${s.driftedProjects} repo(s) drifted, ${s.hot.overdue} overdue hot.md item(s)${s.fixedFiles ? `, ${s.fixedFiles} fixed` : ''}.`
        );
        const toPrint = quiet
          ? result.findings.filter((f) => f.severity === 'error' || f.code === 'DRIFT_DETECTED' || f.code === 'HOT_ITEM_EXPIRED').slice(0, 12)
          : result.findings;
        for (const f of toPrint) {
          console.log(`  [${f.severity.toUpperCase()}] ${f.code} (${f.file}): ${f.message}`);
        }
        if (quiet && result.findings.length > toPrint.length) {
          console.log(`  ...and ${result.findings.length - toPrint.length} more warning(s). Run 'exbrain lint' for full report.`);
        }
      } else {
        console.log(`EX Brain Lint: ${result.summary.filesScanned} files clean.`);
      }
      return result.exitCode;
    }
    default:
      console.error(`Unknown command '${cmd}'. Run 'exbrain --help'.`);
      return 1;
  }
}

process.exitCode = main();
