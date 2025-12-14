import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { SimpleGit, simpleGit } from 'simple-git';
import { RepoSourceOptions } from './types';

export interface PreparedRepo {
  repoPath: string;
  cleanup: () => Promise<void>;
  origin: 'local' | 'remote';
}

const git: SimpleGit = simpleGit();

export async function prepareRepository(options: RepoSourceOptions): Promise<PreparedRepo> {
  const { localPath, remoteUrl } = options;

  if (localPath) {
    const resolved = path.resolve(localPath);
    await fs.access(resolved);
    return {
      repoPath: resolved,
      origin: 'local',
      cleanup: async () => {}
    };
  }

  if (remoteUrl) {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'repo-doc-ai-'));
    await git.clone(remoteUrl, tempDir, ['--depth', '1']);

    return {
      repoPath: tempDir,
      origin: 'remote',
      cleanup: async () => {
        await fs.rm(tempDir, { recursive: true, force: true });
      }
    };
  }

  throw new Error('Provide either a local path or a git URL.');
}
