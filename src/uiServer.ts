import http from 'node:http';
import { URL } from 'node:url';
import { DEFAULT_EXCLUDES, DEFAULT_INCLUDE, DEFAULT_MODEL, normalizeFormat } from './config';
import { analyzeRepository } from './repoAnalyzer';
import { DocumentGenerator } from './documentGenerator';
import { prepareRepository } from './repoSource';
import { renderOutput } from './outputWriter';
import { DocumentFormat } from './types';

interface UiServerOptions {
  port: number;
}

export async function startUiServer(options: UiServerOptions): Promise<void> {
  const server = http.createServer(async (req, res) => {
    const requestUrl = new URL(req.url ?? '/', 'http://localhost');
    if (req.method === 'GET' && requestUrl.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderPage());
      return;
    }

    if (req.method === 'POST' && requestUrl.pathname === '/generate') {
      try {
        const body = await readBody(req);
        const params = new URLSearchParams(body);
        const repoUrl = (params.get('url') ?? '').trim();
        const formatInput = (params.get('format') ?? 'md') as DocumentFormat;
        const format = normalizeFormat(formatInput);
        const title = (params.get('title') ?? '').trim();
        const dryRun = params.get('dryRun') === 'on';

        if (!repoUrl) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(renderPage('Please provide a repository URL.'));
          return;
        }

        const prepared = await prepareRepository({ remoteUrl: repoUrl });
        try {
          const analysis = await analyzeRepository({
            repoPath: prepared.repoPath,
            include: DEFAULT_INCLUDE,
            exclude: DEFAULT_EXCLUDES,
            maxFiles: 40,
            maxCharsPerFile: 4000,
            maxTotalChars: 120000
          });

          const generator = new DocumentGenerator();
          const content = await generator.generate(analysis, {
            format,
            output: 'repo-doc',
            model: DEFAULT_MODEL,
            title: title || undefined,
            dryRun,
            temperature: 0.4
          });

          const output = await renderOutput(content, format);
          res.writeHead(200, {
            'Content-Type': output.contentType,
            'Content-Disposition': `attachment; filename="repo-doc.${output.extension}"`,
            'Cache-Control': 'no-store'
          });
          res.end(output.data);
        } finally {
          await prepared.cleanup();
        }
        return;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unexpected error.';
        res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderPage(message));
        return;
      }
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(options.port, () => {
      console.log(`UI available at http://localhost:${options.port}`);
      resolve();
    });
  });
}

function renderPage(message?: string): string {
  const notice = message ? `<div class="notice">${escapeHtml(message)}</div>` : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>repo-doc-ai</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f2efe9;
      --panel: #ffffff;
      --accent: #2d3c7a;
      --text: #1f1f1f;
      --muted: #6a6a6a;
      --border: #d6d2c9;
      --shadow: rgba(21, 26, 38, 0.08);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "IBM Plex Sans", "Segoe UI", sans-serif;
      color: var(--text);
      background: radial-gradient(circle at top, #ffffff 0%, var(--bg) 55%, #efe7dd 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 32px 16px;
    }
    .card {
      width: min(680px, 100%);
      background: var(--panel);
      border-radius: 20px;
      border: 1px solid var(--border);
      box-shadow: 0 18px 45px var(--shadow);
      padding: 32px;
    }
    h1 {
      margin: 0 0 10px;
      font-size: 32px;
      letter-spacing: -0.02em;
    }
    p {
      margin: 0 0 24px;
      color: var(--muted);
    }
    form {
      display: grid;
      gap: 16px;
    }
    label {
      font-weight: 600;
      font-size: 14px;
    }
    input, select {
      width: 100%;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid var(--border);
      font-size: 14px;
    }
    .row {
      display: grid;
      gap: 16px;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
    button {
      background: var(--accent);
      color: white;
      border: none;
      padding: 12px 18px;
      border-radius: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .checkbox {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: var(--muted);
    }
    .notice {
      background: #fff7d6;
      color: #7a5c00;
      border: 1px solid #f1d36a;
      padding: 10px 14px;
      border-radius: 12px;
      margin-bottom: 16px;
      font-size: 14px;
    }
    .footer {
      margin-top: 18px;
      font-size: 12px;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <main class="card">
    <h1>repo-doc-ai</h1>
    <p>Paste a public Git URL to generate a documentation bundle.</p>
    ${notice}
    <form method="post" action="/generate">
      <div>
        <label for="url">Repository URL</label>
        <input id="url" name="url" type="url" placeholder="https://github.com/org/project" required />
      </div>
      <div class="row">
        <div>
          <label for="format">Output format</label>
          <select id="format" name="format">
            <option value="md">Markdown (.md)</option>
            <option value="txt">Plain text (.txt)</option>
            <option value="pdf">PDF (.pdf)</option>
          </select>
        </div>
        <div>
          <label for="title">Document title (optional)</label>
          <input id="title" name="title" type="text" placeholder="Repo Documentation" />
        </div>
      </div>
      <div class="actions">
        <button type="submit">Generate docs</button>
        <label class="checkbox">
          <input type="checkbox" name="dryRun" />
          Dry run (skip OpenAI)
        </label>
      </div>
    </form>
    <div class="footer">Requires OPENAI_API_KEY for full generation.</div>
  </main>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
