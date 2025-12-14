declare module 'pdfkit' {
  import { Writable } from 'node:stream';

  interface PDFDocumentOptions {
    margin?: number;
  }

  class PDFDocument {
    constructor(options?: PDFDocumentOptions);
    pipe(destination: Writable): Writable;
    fontSize(size: number): this;
    text(text: string, options?: { align?: 'left' | 'center' | 'right' | 'justify' }): this;
    end(): void;
  }

  export = PDFDocument;
}
