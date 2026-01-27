# repo-doc-ai

Generate clean documentation for any GitHub repository (local or remote) from the command line. The tool scans the project, feeds key snippets to OpenAI, and saves the resulting documentation as Markdown, plain text, or PDF.

## Features
- Accept either a local repo path or a remote git URL (open-source project)
- Analyze the most relevant files using glob filters and smart limits
- Summarize via OpenAI (with a dry-run fallback if you lack an API key)
- Export Markdown/Text/PDF reports
- Ready for future UI buttons or download workflows

## Getting Started
1. Install dependencies (Yarn 4+ is recommended):
   ```bash
   yarn install
   ```
2. Add your OpenAI key to the environment (or `.env`):
   ```bash
   export OPENAI_API_KEY=sk-...
   ```
3. Run the CLI via `ts-node` during development:
   ```bash
   yarn cli --path /path/to/local/repo --format pdf --output ./docs.pdf
   ```
4. For a remote repo:
   ```bash
   yarn cli --url https://github.com/openai/openai-node --max-files 60
   ```
5. To skip OpenAI while testing pipelines, pass `--dry-run`.
6. Start the optional web UI (for remote URLs):
   ```bash
   yarn cli --serve --port 8787
   ```

## Building for Distribution
```bash
yarn build
node dist/index.js --path ../some-project
```
Use `yarn start` or install the package globally (after `yarn build`) to expose the `repo-doc-ai` binary defined in `package.json`.

## CLI Options (Partial)
- `--path <dir>`: local repository root
- `--url <git-url>`: clone a remote repo to a temp folder
- `--format <md|txt|pdf>`: output format (default `md`)
- `--output <file>`: output destination (default `repo-doc.md`)
- `--include/--exclude`: glob filters
- `--max-files`, `--max-chars`, `--max-total-chars`: prompt budget controls
- `--model`, `--temperature`: OpenAI tuning knobs
- `--dry-run`: quick local summary without API calls
- `--serve`: run a simple UI that accepts remote Git URLs
- `--port`: port for the UI server (default 8787)

## Roadmap Ideas
- Web UI with upload + download button
- Automated README/site updates on GitHub Actions
- Support for additional AI providers or multi-pass doc generation
