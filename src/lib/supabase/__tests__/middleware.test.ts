import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockGetUser = vi.fn();
const mockExchangeCode = vi.fn();

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: mockGetUser,
      exchangeCodeForSession: mockExchangeCode,
    },
  })),
}));

describe("Supabase Middleware & Auth Callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key-value";
  });

  it("redirects unauthenticated users away from protected routes to /login", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    const { updateSession } = await import("../middleware");

    const req = new NextRequest("http://localhost:3000/dashboard");
    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fdashboard"
    );
  });

  it("redirects authenticated users on /login to /dashboard", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    const { updateSession } = await import("../middleware");

    const req = new NextRequest("http://localhost:3000/login");
    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("forwards OAuth fallback /?code=... to /auth/callback", async () => {
    const { updateSession } = await import("../middleware");

    const req = new NextRequest("http://localhost:3000/?code=abc123");
    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/auth/callback?code=abc123&next=%2Fdashboard"
    );
    expect(mockGetUser).not.toHaveBeenCalled();
  });

  it("skips duplicate getUser() calls on /api/* routes", async () => {
    const { updateSession } = await import("../middleware");

    const req = new NextRequest("http://localhost:3000/api/dashboard");
    const res = await updateSession(req);

    expect(res.status).toBe(200);
    expect(mockGetUser).not.toHaveBeenCalled();
  });

  it("auth callback exchanges code and prevents open redirects", async () => {
    mockExchangeCode.mockResolvedValue({ error: null });
    const { GET } = await import("@/app/auth/callback/route");

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?code=valid-code&next=//evil.com"
    );
    const res = await GET(req);

    expect(mockExchangeCode).toHaveBeenCalledWith("valid-code");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("auth callback redirects to /login?error=auth_callback_failed when exchange fails", async () => {
    mockExchangeCode.mockResolvedValue({ error: { message: "bad code" } });
    const { GET } = await import("@/app/auth/callback/route");

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?code=expired"
    );
    const res = await GET(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?error=auth_callback_failed"
    );
  });
});
