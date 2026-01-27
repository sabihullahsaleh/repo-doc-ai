#!/usr/bin/env node
import { Command } from 'commander';
import path from 'node:path';
import { DEFAULT_EXCLUDES, DEFAULT_INCLUDE, DEFAULT_MODEL, normalizeFormat, resolveOutputPath } from './config';
import { analyzeRepository } from './repoAnalyzer';
import { DocumentGenerator } from './documentGenerator';
import { writeOutput } from './outputWriter';
import { startUiServer } from './uiServer';
import { prepareRepository } from './repoSource';
import { DocumentFormat } from './types';

async function main() {
  const program = new Command();
  program
    .name('repo-doc-ai')
    .description('Create repository documentation using OpenAI.')
    .option('-p, --path <path>', 'Local path to the repository to document')
    .option('-u, --url <url>', 'Remote git url to clone temporarily')
    .option('-f, --format <format>', 'Output format (md|txt|pdf)', 'md')
    .option('-o, --output <path>', 'Output file path', 'repo-doc.md')
    .option('--model <model>', 'OpenAI model id', DEFAULT_MODEL)
    .option('--title <title>', 'Override the generated document title')
    .option('--include <patterns...>', 'Glob patterns to include during analysis')
    .option('--exclude <patterns...>', 'Glob patterns to exclude during analysis')
    .option('--max-files <number>', 'Maximum files to sample', (input) => parseInt(input, 10), 40)
    .option('--max-chars <number>', 'Maximum characters per file sample', (input) => parseInt(input, 10), 4000)
    .option('--max-total-chars <number>', 'Overall character budget for prompts', (input) => parseInt(input, 10), 120000)
    .option('--temperature <number>', 'OpenAI temperature', (input) => parseFloat(input), 0.4)
    .option('--dry-run', 'Skip the OpenAI call and output a local summary', false)
    .option('--serve', 'Start a simple web UI for remote URLs', false)
    .option('--port <number>', 'Port for the UI server', (input) => parseInt(input, 10), 8787)
    .allowExcessArguments(false);

  program.parse(process.argv);
  const opts = program.opts();

  if (opts.serve) {
    await startUiServer({ port: ensureNumber(opts.port, 8787) });
    return;
  }

  if (!opts.path && !opts.url) {
    program.error('Please provide either --path to a local repository or --url to clone.');
  }

  const includePatterns = opts.include ? normalizeArray(opts.include) : DEFAULT_INCLUDE;
  const excludePatterns = DEFAULT_EXCLUDES.concat(opts.exclude ? normalizeArray(opts.exclude) : []);

  const prepared = await prepareRepository({
    localPath: opts.path,
    remoteUrl: opts.url
  });

  try {
    const analysis = await analyzeRepository({
      repoPath: prepared.repoPath,
      include: includePatterns,
      exclude: excludePatterns,
      maxFiles: ensureNumber(opts.maxFiles, 40),
      maxCharsPerFile: ensureNumber(opts.maxChars, 4000),
      maxTotalChars: ensureNumber(opts.maxTotalChars, 120000)
    });

    const format = normalizeFormat(opts.format as DocumentFormat);
    const generator = new DocumentGenerator();
    const content = await generator.generate(analysis, {
      format,
      output: opts.output,
      model: opts.model,
      title: opts.title,
      dryRun: Boolean(opts.dryRun),
      temperature: ensureNumber(opts.temperature, 0.4)
    });

    const outputPath = resolveOutputPath(opts.output);
    await writeOutput(content, format, outputPath);
    console.log(`Documentation saved to ${path.relative(process.cwd(), outputPath)}`);
  } finally {
    await prepared.cleanup();
  }
}

function normalizeArray(value: string | string[]): string[] {
  if (Array.isArray(value)) {
    return value;
  }
  if (typeof value === 'string') {
    return [value];
  }
  return [];
}

function ensureNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === 'string' ? Number(value) : value;
  if (typeof parsed === 'number' && !Number.isNaN(parsed)) {
    return parsed;
  }
  return fallback;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
