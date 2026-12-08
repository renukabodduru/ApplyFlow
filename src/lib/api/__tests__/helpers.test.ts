import { describe, expect, it } from "vitest";
import {
  badRequest,
  isValidUuid,
  notFound,
  parseJsonBody,
  serverError,
  unwrapRelation,
} from "../helpers";

describe("API Helpers", () => {
  it("validates UUID v4 format strictly", () => {
    expect(isValidUuid("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isValidUuid("not-a-uuid")).toBe(false);
    expect(isValidUuid("")).toBe(false);
  });

  it("unwraps single or array Supabase relations", () => {
    expect(unwrapRelation({ id: "1" })).toEqual({ id: "1" });
    expect(unwrapRelation([{ id: "2" }])).toEqual({ id: "2" });
    expect(unwrapRelation([])).toBeNull();
    expect(unwrapRelation(null)).toBeNull();
  });

  it("parses valid JSON and rejects malformed JSON with 400", async () => {
    const valid = await parseJsonBody(
      new Request("http://localhost:3000/api/test", {
        method: "POST",
        body: JSON.stringify({ ok: true }),
      })
    );
    expect(valid.errorResponse).toBeNull();
    expect(valid.data).toEqual({ ok: true });

    const invalid = await parseJsonBody(
      new Request("http://localhost:3000/api/test", {
        method: "POST",
        body: "{bad-json",
      })
    );
    expect(invalid.data).toBeNull();
    expect(invalid.errorResponse?.status).toBe(400);
  });

  it("returns standard JSON error responses", async () => {
    const b = badRequest("Bad input");
    expect(b.status).toBe(400);
    expect(await b.json()).toEqual({ error: "Bad input" });

    const n = notFound("Missing");
    expect(n.status).toBe(404);
    expect(await n.json()).toEqual({ error: "Missing" });

    const s = serverError("Boom");
    expect(s.status).toBe(500);
    expect(await s.json()).toEqual({ error: "Boom" });
  });
});
