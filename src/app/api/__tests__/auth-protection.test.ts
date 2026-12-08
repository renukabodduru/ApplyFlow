import { describe, expect, it, vi, beforeEach } from "vitest";

describe("API Route Auth & Security Guards", () => {
  beforeEach(() => {
    vi.resetModules();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it("health endpoint reports supabaseConfigured=false when env vars are absent", async () => {
    const { GET } = await import("@/app/api/health/route");
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.supabaseConfigured).toBe(false);
  });

  it("applications endpoint rejects requests with 503 when Supabase is not configured", async () => {
    const { GET } = await import("@/app/api/applications/route");
    const res = await GET(new Request("http://localhost:3000/api/applications"));
    expect(res.status).toBe(503);
  });

  it("extension endpoint rejects unconfigured/unauthenticated requests", async () => {
    const { POST } = await import("@/app/api/v1/extension/applications/route");
    const res = await POST(
      new Request("http://localhost:3000/api/v1/extension/applications", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(res.status).toBe(503);
  });
});
