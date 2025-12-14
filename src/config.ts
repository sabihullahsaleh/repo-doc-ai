import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { DocumentFormat } from './types';

loadEnv();

export const DEFAULT_EXCLUDES = [
  '**/node_modules/**',
  '**/.git/**',
  '**/.next/**',
  '**/dist/**',
  '**/build/**',
  '**/.turbo/**',
  '**/.cache/**'
];

export const DEFAULT_INCLUDE = ['**/*'];

export const DEFAULT_MODEL = 'gpt-4o-mini';

export function normalizeFormat(format: DocumentFormat): DocumentFormat {
  if (format === 'markdown') {
    return 'md';
  }
  if (format === 'text') {
    return 'txt';
  }
  return format;
}

export function resolveOutputPath(output: string): string {
  if (path.isAbsolute(output)) {
    return output;
  }
  return path.resolve(process.cwd(), output);
}

export function getOpenAIKey(): string | undefined {
  return process.env.OPENAI_API_KEY;
}
