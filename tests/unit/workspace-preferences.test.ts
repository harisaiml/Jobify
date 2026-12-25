import { describe, expect, it } from "vitest";
import {
  defaultPreferences,
  readPreferences,
  workspacePreferencesSchema,
} from "@/lib/workspace-preferences";

describe("workspace preferences", () => {
  it("restores a valid name and palette", () => {
    expect(
      readPreferences('{"name":"  Alex  ","theme":"rose","image":null}'),
    ).toEqual({ name: "Alex", theme: "rose", image: null });
  });

  it("falls back to defaults for invalid stored data", () => {
    expect(readPreferences("invalid")).toEqual(defaultPreferences);
    expect(
      readPreferences('{"name":"Alex","theme":"unknown","image":null}'),
    ).toEqual(defaultPreferences);
    expect(
      workspacePreferencesSchema.safeParse({
        ...defaultPreferences,
        image: "https://example.com/image.png",
      }).success,
    ).toBe(false);
  });
});
