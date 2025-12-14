import fs from 'node:fs';
import fsp from 'node:fs/promises';
import PDFDocument from 'pdfkit';
import { DocumentFormat } from './types';

export async function writeOutput(content: string, format: DocumentFormat, outputPath: string): Promise<void> {
  const normalized = normalize(format);
  if (normalized === 'pdf') {
    await writePdf(content, outputPath);
    return;
  }
  await fsp.writeFile(outputPath, content, 'utf8');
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

function normalize(format: DocumentFormat): DocumentFormat {
  if (format === 'markdown') {
    return 'md';
  }
  if (format === 'text') {
    return 'txt';
  }
  return format;
}
