import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "@/lib/env";
import { ingestJobs } from "@/lib/jobs/ingest";
import { cleanupExpiredResumeData } from "@/lib/resume/store";

export const maxDuration = 300;

function authorized(request: Request): boolean {
  const secret = env.CRON_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  const expected = secret ? Buffer.from(`Bearer ${secret}`) : Buffer.alloc(0);
  const actual = Buffer.from(authorization);
  return (
    expected.length > 0 &&
    actual.length === expected.length &&
    timingSafeEqual(actual, expected)
  );
}

async function handleIngest(
  request: Request,
  extractSkills: boolean,
): Promise<Response> {
  if (!authorized(request))
    return Response.json({ error: "Not authorized." }, { status: 401 });
  if (!env.DATABASE_URL || (extractSkills && !env.OPENAI_API_KEY)) {
    return Response.json(
      {
        error:
          "The job refresh could not start. Check the service configuration.",
      },
      { status: 503 },
    );
  }

  try {
    const cleanup = await cleanupExpiredResumeData();
    const result = await ingestJobs({ extractSkills });
    const summary = { ...result, cleanup };
    console.info("[jobs] refresh complete", summary);
    return Response.json(summary);
  } catch (error) {
    console.error("[jobs] refresh failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      code:
        typeof error === "object" && error !== null && "code" in error
          ? String(error.code)
          : undefined,
    });
    return Response.json(
      { error: "The job refresh could not finish. Try again later." },
      { status: 502 },
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return handleIngest(request, true);
}

export async function POST(request: Request): Promise<Response> {
  let extractSkills = true;
  const rawBody = await request.text();
  if (rawBody.trim()) {
    let json: unknown;
    try {
      json = JSON.parse(rawBody);
    } catch {
      return Response.json(
        { error: "Invalid refresh options." },
        { status: 400 },
      );
    }
    const body = z
      .object({ extractSkills: z.boolean().default(true) })
      .safeParse(json);
    if (!body.success)
      return Response.json(
        { error: "Invalid refresh options." },
        { status: 400 },
      );
    extractSkills = body.data.extractSkills;
  }
  return handleIngest(request, extractSkills);
}
