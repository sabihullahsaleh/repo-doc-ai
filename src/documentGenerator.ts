import OpenAI from 'openai';
import { getOpenAIKey } from './config';
import { GenerationOptions, RepoAnalysis } from './types';

const PROMPT_PREAMBLE = `You are an expert technical writer helping developers understand a repository. \
Create a thorough yet concise documentation outline describing purpose, setup, main components, APIs, data flow, and potential next steps.`;

export class DocumentGenerator {
  private client: OpenAI | undefined;

  private ensureClient(): OpenAI {
    if (!this.client) {
      const apiKey = getOpenAIKey();
      if (!apiKey) {
        throw new Error('OPENAI_API_KEY is missing. Add it to your environment or .env file.');
      }
      this.client = new OpenAI({ apiKey });
    }
    return this.client;
  }

  async generate(analysis: RepoAnalysis, options: GenerationOptions): Promise<string> {
    if (options.dryRun) {
      return fallbackDocumentation(analysis, options);
    }

    const client = this.ensureClient();
    const context = buildContext(analysis);

    try {
      const response = await client.responses.create({
        model: options.model,
        temperature: options.temperature,
        input: [
          { role: 'system', content: PROMPT_PREAMBLE },
          {
            role: 'user',
            content: `Repository: ${analysis.repoName}\n` +
              `${options.title ? `Preferred title: ${options.title}\n` : ''}` +
              `Metadata: ${JSON.stringify(analysis.metadata, null, 2)}\n` +
              `File samples:\n${context}`
          }
        ]
      });

      return response.output_text || fallbackDocumentation(analysis, options);
    } catch (error) {
      console.warn('OpenAI generation failed, falling back to local summary.', error);
      return fallbackDocumentation(analysis, options);
    }
  }
}

function buildContext(analysis: RepoAnalysis): string {
  return analysis.files
    .map((file) => `### ${file.path}\nLanguage: ${file.language}\nSnippet:\n${file.snippet}`)
    .join('\n\n');
}

function fallbackDocumentation(analysis: RepoAnalysis, options: GenerationOptions): string {
  const intro = options.title || `Documentation for ${analysis.repoName}`;
  const lines = [`# ${intro}`, '', '## Overview', analysis.metadata.description || 'No description available.'];
  lines.push('', '## Files (truncated)');
  for (const file of analysis.files) {
    lines.push(`- ${file.path} (${file.language})`);
  }
  if (analysis.metadata.readme) {
    lines.push('', '## README excerpt', analysis.metadata.readme.slice(0, 2000));
  }
  return lines.join('\n');
}
