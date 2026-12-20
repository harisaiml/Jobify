import { z } from "zod";
import { env } from "@/lib/env";
import { hasValidEncryptionKey } from "@/lib/resume/encryption";
import { requestClientKey } from "@/lib/resume/request";
import {
  deleteStoredResume,
  ResumeStoreError,
  updateStoredResumeSkills,
} from "@/lib/resume/store";
import {
  takeResumeDeleteRequest,
  takeResumeUpdateRequest,
} from "@/lib/resume/rate-limit";

const resumeIdSchema = z.string().uuid();
const updateSchema = z.object({
  skills: z
    .array(z.object({ name: z.string(), evidence: z.string().optional() }))
    .max(100),
});

function unavailable(): Response | null {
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
  return null;
}

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/resume/[id]">,
): Promise<Response> {
  const limit = await takeResumeUpdateRequest(
    requestClientKey(request.headers),
  );
  if (!limit.available)
    return Response.json(
      { error: "Skill updates are temporarily unavailable. Try again later." },
      { status: 503 },
    );
  if (!limit.allowed)
    return Response.json(
      { error: "Too many resume updates. Wait a few minutes and try again." },
      { status: 429 },
    );
  const unavailableResponse = unavailable();
  if (unavailableResponse) return unavailableResponse;

  const { id } = await context.params;
  if (!resumeIdSchema.safeParse(id).success)
    return Response.json({ error: "Resume not found." }, { status: 404 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Send valid JSON with a skills list." },
      { status: 400 },
    );
  }
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success)
    return Response.json(
      { error: "Send up to 100 skills with names under 120 characters." },
      { status: 400 },
    );

  try {
    const profile = await updateStoredResumeSkills(id, parsed.data.skills);
    return profile
      ? Response.json({ profile })
      : Response.json(
          {
            error: "Resume not found or expired. Upload it again to continue.",
          },
          { status: 404 },
        );
  } catch (error) {
    if (error instanceof ResumeStoreError)
      return Response.json({ error: error.message }, { status: 400 });
    return Response.json(
      { error: "The skill list could not be saved. Try again." },
      { status: 503 },
    );
  }
}

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/resume/[id]">,
): Promise<Response> {
  const limit = await takeResumeDeleteRequest(
    requestClientKey(request.headers),
  );
  if (!limit.available)
    return Response.json(
      { error: "Resume deletion is temporarily unavailable. Try again later." },
      { status: 503 },
    );
  if (!limit.allowed)
    return Response.json(
      { error: "Too many resume actions. Wait a few minutes and try again." },
      { status: 429 },
    );
  if (!env.DATABASE_URL) {
    return Response.json(
      {
        error:
          "Secure resume storage is not available right now. Please try again later.",
      },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  if (!resumeIdSchema.safeParse(id).success)
    return Response.json({ error: "Resume not found." }, { status: 404 });
  try {
    const deleted = await deleteStoredResume(id);
    return deleted
      ? Response.json({ deleted: true })
      : Response.json({ error: "Resume not found." }, { status: 404 });
  } catch {
    return Response.json(
      { error: "The resume could not be deleted. Try again." },
      { status: 503 },
    );
  }
}
