export type DocumentFormat = 'md' | 'markdown' | 'txt' | 'text' | 'pdf';

export interface FileSummary {
  path: string;
  language: string;
  length: number;
  snippet: string;
}

export interface RepoMetadata {
  repoName: string;
  description?: string;
  defaultBranch?: string;
  latestCommit?: {
    hash: string;
    author: string;
    date: string;
    message: string;
  };
  packageName?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  readme?: string;
}

export interface RepoAnalysis {
  repoPath: string;
  repoName: string;
  files: FileSummary[];
  metadata: RepoMetadata;
}

export interface AnalyzerOptions {
  repoPath: string;
  include: string[];
  exclude: string[];
  maxFiles: number;
  maxCharsPerFile: number;
  maxTotalChars: number;
}

export interface GenerationOptions {
  format: DocumentFormat;
  output: string;
  model: string;
  title?: string;
  dryRun: boolean;
  temperature: number;
}

export interface RepoSourceOptions {
  localPath?: string;
  remoteUrl?: string;
}
