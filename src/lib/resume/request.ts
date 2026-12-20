import { z } from "zod";
import {
  parseResumeFile,
  parseResumeText,
  ResumeParseError,
} from "@/lib/resume/parse";

export class ResumeRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ResumeRequestError";
  }
}

const textRequestSchema = z.object({
  text: z.string().trim().min(1).max(100_000),
});

export async function readResumeText(request: Request): Promise<string> {
  const contentType = request.headers.get("content-type")?.split(";")[0];
  if (contentType === "multipart/form-data") {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File))
      throw new ResumeRequestError(
        400,
        "Choose a PDF or DOCX file to continue.",
      );
    return parseResumeFile(file);
  }

  if (contentType === "application/json") {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ResumeRequestError(400, "Send valid JSON with a text field.");
    }
    const parsed = textRequestSchema.safeParse(body);
    if (!parsed.success)
      throw new ResumeRequestError(
        400,
        "Paste resume text between 1 and 100,000 characters.",
      );
    return parseResumeText(parsed.data.text);
  }

  throw new ResumeRequestError(415, "Send a PDF, DOCX, or JSON resume text.");
}

export function resumeErrorResponse(error: unknown): Response {
  if (error instanceof ResumeRequestError)
    return Response.json({ error: error.message }, { status: error.status });
  if (error instanceof ResumeParseError) {
    const status =
      error.code === "FILE_TOO_LARGE" || error.code === "TEXT_TOO_LARGE"
        ? 413
        : error.code === "UNSUPPORTED_FILE"
          ? 415
          : error.code === "PARSE_FAILED"
            ? 422
            : 400;
    return Response.json({ error: error.message }, { status });
  }
  return Response.json(
    {
      error:
        "We couldn’t process this resume. Try again or paste a text-based version.",
    },
    { status: 500 },
  );
}

export function requestClientKey(headers: Headers): string {
  return (
    headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}
