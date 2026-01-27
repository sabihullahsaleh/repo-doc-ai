import fs from 'node:fs';
import fsp from 'node:fs/promises';
import { PassThrough } from 'node:stream';
import PDFDocument from 'pdfkit';
import { DocumentFormat } from './types';

export interface RenderedOutput {
  data: Buffer;
  contentType: string;
  extension: DocumentFormat;
}

export async function writeOutput(content: string, format: DocumentFormat, outputPath: string): Promise<void> {
  const normalized = normalize(format);
  if (normalized === 'pdf') {
    await writePdf(content, outputPath);
    return;
  }
  await fsp.writeFile(outputPath, content, 'utf8');
}

export async function renderOutput(content: string, format: DocumentFormat): Promise<RenderedOutput> {
  const normalized = normalize(format);
  if (normalized === 'pdf') {
    const data = await renderPdfBuffer(content);
    return {
      data,
      contentType: 'application/pdf',
      extension: 'pdf'
    };
  }

  const extension = normalized;
  const contentType = normalized === 'md'
    ? 'text/markdown; charset=utf-8'
    : 'text/plain; charset=utf-8';

  return {
    data: Buffer.from(content, 'utf8'),
    contentType,
    extension
  };
}

async function writePdf(content: string, outputPath: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(outputPath);
    doc.pipe(stream);
    doc.fontSize(12).text(content, { align: 'left' });
    doc.end();
    stream.on('finish', () => resolve());
    stream.on('error', (error) => reject(error));
  });
}

async function renderPdfBuffer(content: string): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const stream = new PassThrough();
    const chunks: Buffer[] = [];

    stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', (error) => reject(error));

    doc.pipe(stream);
    doc.fontSize(12).text(content, { align: 'left' });
    doc.end();
  });
}

function normalize(format: DocumentFormat): DocumentFormat {
  if (format === 'markdown') {
    return 'md';
  }
  if (format === 'text') {
    return 'txt';
  }
  return format;
}
