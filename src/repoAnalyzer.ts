import fs from 'node:fs/promises';
import path from 'node:path';
import fg from 'fast-glob';
import { simpleGit } from 'simple-git';
import { AnalyzerOptions, FileSummary, RepoAnalysis, RepoMetadata } from './types';

const TEXT_ENCODINGS = ['.md', '.ts', '.tsx', '.js', '.jsx', '.json', '.yml', '.yaml', '.css', '.scss', '.html', '.txt', '.py', '.rb', '.go', '.rs'];
const README_CANDIDATES = ['README.md', 'README.MD', 'readme.md', 'README', 'readme'];

export async function analyzeRepository(options: AnalyzerOptions): Promise<RepoAnalysis> {
  const { repoPath, include, exclude, maxFiles, maxCharsPerFile, maxTotalChars } = options;
  const relativeFiles = await fg(include, {
    cwd: repoPath,
    ignore: exclude,
    dot: false,
    onlyFiles: true
  });

  const files: FileSummary[] = [];
  let totalChars = 0;

  for (const file of relativeFiles) {
    if (files.length >= maxFiles || totalChars >= maxTotalChars) {
      break;
    }

    const fullPath = path.join(repoPath, file);
    try {
      const buffer = await fs.readFile(fullPath);
      if (isBinary(buffer)) {
        continue;
      }
      const snippet = buffer.toString('utf8').slice(0, maxCharsPerFile);
      totalChars += snippet.length;
      files.push({
        path: file,
        language: detectLanguage(file),
        length: buffer.length,
        snippet
      });
    } catch {
      // Skip files that can't be read.
    }
  }

  const repoName = path.basename(repoPath);
  const metadata = await collectMetadata(repoPath, repoName);

  return {
    repoPath,
    repoName,
    files,
    metadata
  };
}

async function collectMetadata(repoPath: string, repoName: string): Promise<RepoMetadata> {
  const metadata: RepoMetadata = { repoName };
  const git = simpleGit({ baseDir: repoPath });
  try {
    const log = await git.log({ n: 1 });
    if (log.latest) {
      metadata.latestCommit = {
        hash: log.latest.hash,
        author: log.latest.author_name,
        date: log.latest.date,
        message: log.latest.message
      };
      metadata.defaultBranch = log.latest.refs || undefined;
    }
  } catch {
    // Non-git directory support
  }

  try {
    const pkgRaw = await fs.readFile(path.join(repoPath, 'package.json'), 'utf8');
    const pkg = JSON.parse(pkgRaw);
    metadata.packageName = pkg.name;
    metadata.description = pkg.description;
    metadata.scripts = pkg.scripts;
    metadata.dependencies = pkg.dependencies;
    metadata.devDependencies = pkg.devDependencies;
  } catch {
    // ignore
  }

  const readmePath = await findReadme(repoPath);
  if (readmePath) {
    try {
      const readme = await fs.readFile(readmePath, 'utf8');
      metadata.readme = readme.slice(0, 8000);
    } catch {
      // ignore
    }
  }

  return metadata;
}

async function findReadme(repoPath: string): Promise<string | undefined> {
  for (const candidate of README_CANDIDATES) {
    const fullPath = path.join(repoPath, candidate);
    try {
      await fs.access(fullPath);
      return fullPath;
    } catch {
      // keep scanning
    }
  }
  return undefined;
}

function detectLanguage(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (!ext) {
    return 'text';
  }
  if (TEXT_ENCODINGS.includes(ext)) {
    return ext.replace('.', '');
  }
  return ext.replace('.', '');
}

function isBinary(buffer: Buffer): boolean {
  const sample = buffer.slice(0, 800);
  for (const byte of sample) {
    if (byte === 0) {
      return true;
    }
  }
  return false;
}
