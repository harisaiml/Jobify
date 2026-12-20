import mammoth from "mammoth";
import { getData } from "pdf-parse/worker";
import { PDFParse } from "pdf-parse";

PDFParse.setWorker(getData());

export const MAX_RESUME_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_RESUME_TEXT_CHARS = 100_000;

export type ResumeParseErrorCode =
  | "EMPTY_FILE"
  | "FILE_TOO_LARGE"
  | "UNSUPPORTED_FILE"
  | "EMPTY_TEXT"
  | "TEXT_TOO_LARGE"
  | "PARSE_FAILED";

export class ResumeParseError extends Error {
  constructor(
    readonly code: ResumeParseErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ResumeParseError";
  }
}

type ResumeFormat = "pdf" | "docx";

function detectFormat(bytes: Uint8Array): ResumeFormat {
  const pdfHeader = new TextDecoder().decode(bytes.subarray(0, 5));
  if (pdfHeader === "%PDF-") return "pdf";

  if (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  ) {
    return "docx";
  }

  throw new ResumeParseError("UNSUPPORTED_FILE", "Choose a PDF or DOCX file.");
}

function validateText(text: string): string {
  const normalized = text
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .trim();
  if (!normalized) {
    throw new ResumeParseError(
      "EMPTY_TEXT",
      "No readable text was found. Try another file or paste your resume text.",
    );
  }
  if (normalized.length > MAX_RESUME_TEXT_CHARS) {
    throw new ResumeParseError(
      "TEXT_TOO_LARGE",
      "This resume contains too much text to process. Try a shorter version.",
    );
  }
  return normalized;
}

export function parseResumeText(text: string): string {
  return validateText(text);
}

export async function parseResumeFile(file: File): Promise<string> {
  if (file.size === 0) {
    throw new ResumeParseError("EMPTY_FILE", "The selected file is empty.");
  }
  if (file.size > MAX_RESUME_FILE_BYTES) {
    throw new ResumeParseError(
      "FILE_TOO_LARGE",
      "Choose a file smaller than 5 MB.",
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = detectFormat(bytes);

  try {
    if (format === "pdf") {
      const parser = new PDFParse({ data: bytes });
      try {
        const result = await parser.getText();
        return validateText(result.text);
      } finally {
        await parser.destroy();
      }
    }

    const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    return validateText(result.value);
  } catch (error) {
    if (error instanceof ResumeParseError) throw error;
    throw new ResumeParseError(
      "PARSE_FAILED",
      "We couldn’t read this file. Try saving it again or paste your resume text.",
    );
  }
}
