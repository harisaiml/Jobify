import { env } from "@/lib/env";
import { extractResumeProfile } from "@/lib/resume/extract";
import { ResumeParseError } from "@/lib/resume/parse";
import {
  readResumeText,
  requestClientKey,
  resumeErrorResponse,
} from "@/lib/resume/request";
import { createStoredResume, ResumeStoreError } from "@/lib/resume/store";
import { hasValidEncryptionKey } from "@/lib/resume/encryption";
import { takeResumeUploadRequest } from "@/lib/resume/rate-limit";

const MAX_REQUEST_BYTES = 6 * 1024 * 1024;

export async function POST(request: Request): Promise<Response> {
  const limit = await takeResumeUploadRequest(
    requestClientKey(request.headers),
  );
  if (!limit.available) {
    return Response.json(
      {
        error: "Resume processing is temporarily unavailable. Try again later.",
      },
      { status: 503 },
    );
  }
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many resume uploads. Wait a few minutes and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }
  if (!env.DATABASE_URL) {
    return Response.json(
      {
        error:
          "Secure resume storage is not available right now. Please try again later.",
      },
      { status: 503 },
    );
  }
  if (!hasValidEncryptionKey()) {
    return Response.json(
      {
        error:
          "Secure resume storage is not available right now. Please try again later.",
      },
      { status: 503 },
    );
  }
  if (!env.OPENAI_API_KEY) {
    return Response.json(
      {
        error:
          "Skill extraction is temporarily unavailable. Please try again later.",
      },
      { status: 503 },
    );
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_REQUEST_BYTES) {
    return Response.json(
      { error: "Choose a file smaller than 5 MB." },
      { status: 413 },
    );
  }

  let resumeText: string;
  try {
    resumeText = await readResumeText(request);
  } catch (error) {
    return resumeErrorResponse(error);
  }

  let profile;
  try {
    profile = await extractResumeProfile(resumeText);
  } catch {
    return Response.json(
      {
        error:
          "We couldn’t extract skills from this resume. Try again or paste a text-based version.",
      },
      { status: 502 },
    );
  }

  try {
    const storedResume = await createStoredResume(resumeText, profile);
    return Response.json(
      { resumeId: storedResume.id, expiresAt: storedResume.expiresAt, profile },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof ResumeStoreError)
      return Response.json({ error: error.message }, { status: 400 });
    if (error instanceof ResumeParseError) return resumeErrorResponse(error);
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String(error.code)
        : undefined;
    console.error("[resume] save failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      code,
    });
    return Response.json(
      {
        error:
          "Your skills were extracted, but we couldn’t save them securely. Please try again.",
      },
      { status: 503 },
    );
  }
}
