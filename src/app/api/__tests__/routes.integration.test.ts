import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";

const mockRequireApiAuth = vi.fn();
const mockAdminFrom = vi.fn();
const mockAdminStorageRemove = vi.fn();
const mockAdminDeleteUser = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  requireApiAuth: mockRequireApiAuth,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(() => ({
    from: mockAdminFrom,
    storage: {
      from: vi.fn(() => ({
        remove: mockAdminStorageRemove,
      })),
    },
    auth: {
      admin: {
        deleteUser: mockAdminDeleteUser,
      },
    },
  })),
}));

vi.mock("@/lib/supabase/config", async () => {
  const actual = await vi.importActual<typeof import("@/lib/supabase/config")>(
    "@/lib/supabase/config"
  );
  return {
    ...actual,
    isSupabaseAdminConfigured: vi.fn(() => true),
  };
});

/**
 * Creates a fluent chainable Supabase query stub returning `result` when awaited.
 */
function createQueryStub(result: { data?: unknown; error?: unknown }) {
  const resolved = { data: result.data ?? null, error: result.error ?? null };
  const chain: Record<string, unknown> = {
    select: vi.fn(() => chain),
    insert: vi.fn(() => chain),
    update: vi.fn(() => chain),
    upsert: vi.fn(() => chain),
    delete: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    is: vi.fn(() => chain),
    not: vi.fn(() => chain),
    or: vi.fn(() => chain),
    order: vi.fn(() => chain),
    limit: vi.fn(() => chain),
    single: vi.fn(async () => resolved),
    maybeSingle: vi.fn(async () => resolved),
    then: (
      onFulfilled?: (val: typeof resolved) => unknown,
      onRejected?: (err: unknown) => unknown
    ) => Promise.resolve(resolved).then(onFulfilled, onRejected),
  };
  return chain;
}

const TEST_USER = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "student@university.edu",
  user_metadata: { full_name: "Test Student" },
};

describe("ApplyFlow API Route Handlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/applications returns 401 when unauthenticated", async () => {
    mockRequireApiAuth.mockResolvedValue({
      supabase: null,
      user: null,
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const { GET } = await import("@/app/api/applications/route");
    const res = await GET(new Request("http://localhost:3000/api/applications"));
    expect(res.status).toBe(401);
  });

  it("GET and POST /api/applications list, validate, and create applications", async () => {
    const createdRow = {
      id: "22222222-2222-4222-8222-222222222222",
      company: "Stripe",
      job_title: "SWE Intern",
      status: "Applied",
      next_follow_up_date: "2026-12-20",
      resume: [{ id: "r1", title: "SWE v1", role_category: "Software Engineering", file_name: "cv.pdf" }],
    };

    const insertMock = vi.fn(() => createQueryStub({ data: createdRow }));
    const fromMock = vi.fn((table: string) => {
      if (table === "applications") {
        return {
          ...createQueryStub({ data: [createdRow] }),
          insert: insertMock,
        };
      }
      return createQueryStub({ data: null });
    });

    mockRequireApiAuth.mockResolvedValue({
      supabase: { from: fromMock },
      user: TEST_USER,
      errorResponse: null,
    });

    const { GET, POST } = await import("@/app/api/applications/route");

    const listRes = await GET(
      new Request(
        "http://localhost:3000/api/applications?search=Stripe&status=Applied"
      )
    );
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.applications).toHaveLength(1);
    expect(listBody.applications[0].resume).toEqual({
      id: "r1",
      title: "SWE v1",
      role_category: "Software Engineering",
      file_name: "cv.pdf",
    });

    // Reject invalid body
    const badRes = await POST(
      new Request("http://localhost:3000/api/applications", {
        method: "POST",
        body: JSON.stringify({ company: "" }),
      })
    );
    expect(badRes.status).toBe(400);

    // Valid creation + auto follow-up + event
    const okRes = await POST(
      new Request("http://localhost:3000/api/applications", {
        method: "POST",
        body: JSON.stringify({
          company: "Stripe",
          job_title: "SWE Intern",
          status: "Applied",
          next_follow_up_date: "2026-12-20",
        }),
      })
    );
    expect(okRes.status).toBe(201);
    expect(fromMock).toHaveBeenCalledWith("application_events");
    expect(fromMock).toHaveBeenCalledWith("follow_ups");
  });

  it("PATCH and DELETE /api/applications/[id] log stage transitions and delete safely", async () => {
    const appId = "22222222-2222-4222-8222-222222222222";
    const existing = {
      id: appId,
      company: "Figma",
      job_title: "Product Engineer",
      status: "Applied",
    };
    const updated = { ...existing, status: "Interview", resume: null };

    const fromMock = vi.fn((table: string) => {
      if (table === "applications") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              eq: vi.fn(() => ({
                maybeSingle: vi.fn(async () => ({ data: existing, error: null })),
              })),
            })),
          })),
          update: vi.fn(() => createQueryStub({ data: updated })),
          delete: vi.fn(() => createQueryStub({ data: { id: appId } })),
        };
      }
      return createQueryStub({ data: null });
    });

    mockRequireApiAuth.mockResolvedValue({
      supabase: { from: fromMock },
      user: TEST_USER,
      errorResponse: null,
    });

    const { PATCH, DELETE } = await import("@/app/api/applications/[id]/route");

    const badId = await PATCH(
      new Request("http://localhost:3000/api/applications/bad", {
        method: "PATCH",
        body: JSON.stringify({ status: "Interview" }),
      }),
      { params: Promise.resolve({ id: "bad" }) }
    );
    expect(badId.status).toBe(400);

    const patchRes = await PATCH(
      new Request(`http://localhost:3000/api/applications/${appId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "Interview" }),
      }),
      { params: Promise.resolve({ id: appId }) }
    );
    expect(patchRes.status).toBe(200);
    const patchBody = await patchRes.json();
    expect(patchBody.application.status).toBe("Interview");

    const delRes = await DELETE(
      new Request(`http://localhost:3000/api/applications/${appId}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: appId }) }
    );
    expect(delRes.status).toBe(200);
    expect(await delRes.json()).toEqual({ deleted: true, id: appId });
  });

  it("GET /api/dashboard aggregates metrics, activity, follow-ups, and 14-day trends", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const fromMock = vi.fn((table: string) => {
      if (table === "applications") {
        return createQueryStub({
          data: [
            { id: "1", status: "Saved", applied_date: null, created_at: `${today}T10:00:00Z` },
            { id: "2", status: "Applied", applied_date: today, created_at: `${today}T10:00:00Z` },
            { id: "3", status: "Interview", applied_date: today, created_at: `${today}T10:00:00Z` },
            { id: "4", status: "Offer", applied_date: today, created_at: `${today}T10:00:00Z` },
            { id: "5", status: "Rejected", applied_date: today, created_at: `${today}T10:00:00Z` },
          ],
        });
      }
      if (table === "application_events") {
        return createQueryStub({
          data: [{ id: "e1", summary: "Added role", application: { id: "2", company: "Stripe", job_title: "SWE" }, created_at: `${today}T10:00:00Z` }],
        });
      }
      return createQueryStub({
        data: [{ id: "f1", title: "Follow up", due_date: today, completed: false, application: { id: "2", company: "Stripe", job_title: "SWE", status: "Applied" } }],
      });
    });

    mockRequireApiAuth.mockResolvedValue({
      supabase: { from: fromMock },
      user: TEST_USER,
      errorResponse: null,
    });

    const { GET } = await import("@/app/api/dashboard/route");
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.metrics).toEqual({
      total: 5,
      inProgress: 2, // Applied + Interview
      interviews: 1,
      rejected: 1,
      offers: 1,
    });
    expect(body.trends).toHaveLength(14);
    expect(body.recentActivity).toHaveLength(1);
    expect(body.upcomingFollowUps).toHaveLength(1);
  });

  it("POST /api/follow-ups and PATCH /api/follow-ups/[id] create and complete reminders", async () => {
    const appId = "22222222-2222-4222-8222-222222222222";
    const fuId = "33333333-3333-4333-8333-333333333333";

    const fromMock = vi.fn((table: string) => {
      if (table === "applications") {
        return createQueryStub({
          data: { id: appId, company: "Unstop", job_title: "Intern", next_follow_up_date: null },
        });
      }
      if (table === "follow_ups") {
        return createQueryStub({
          data: {
            id: fuId,
            application_id: appId,
            title: "Follow up on Unstop",
            due_date: "2026-12-15",
            completed: false,
            application: { id: appId, company: "Unstop", job_title: "Intern", status: "Applied" },
          },
        });
      }
      return createQueryStub({ data: null });
    });

    mockRequireApiAuth.mockResolvedValue({
      supabase: { from: fromMock },
      user: TEST_USER,
      errorResponse: null,
    });

    const { POST } = await import("@/app/api/follow-ups/route");
    const createRes = await POST(
      new Request("http://localhost:3000/api/follow-ups", {
        method: "POST",
        body: JSON.stringify({
          application_id: appId,
          title: "Follow up on Unstop",
          due_date: "2026-12-15",
        }),
      })
    );
    expect(createRes.status).toBe(201);

    const { PATCH } = await import("@/app/api/follow-ups/[id]/route");
    const patchRes = await PATCH(
      new Request(`http://localhost:3000/api/follow-ups/${fuId}`, {
        method: "PATCH",
        body: JSON.stringify({ completed: true }),
      }),
      { params: Promise.resolve({ id: fuId }) }
    );
    expect(patchRes.status).toBe(200);
  });

  it("POST /api/resumes blocks spoofed PDF and uploads valid PDF", async () => {
    const uploadMock = vi.fn(async () => ({ error: null }));
    const fromMock = vi.fn((table: string) => {
      if (table === "resumes") {
        return createQueryStub({
          data: { id: "r1", title: "SWE Resume", role_category: "Software Engineering" },
        });
      }
      return createQueryStub({ data: [] });
    });

    mockRequireApiAuth.mockResolvedValue({
      supabase: {
        from: fromMock,
        storage: { from: vi.fn(() => ({ upload: uploadMock, remove: vi.fn() })) },
      },
      user: TEST_USER,
      errorResponse: null,
    });

    const { POST } = await import("@/app/api/resumes/route");

    // Spoofed PDF
    const badFd = new FormData();
    badFd.append(
      "file",
      new File([Buffer.from("<html>evil</html>")], "evil.pdf", {
        type: "application/pdf",
      })
    );
    badFd.append("title", "Fake PDF");
    const badRes = await POST(
      new Request("http://localhost:3000/api/resumes", {
        method: "POST",
        body: badFd,
      })
    );
    expect(badRes.status).toBe(400);
    expect(uploadMock).not.toHaveBeenCalled();

    // Valid PDF
    const goodFd = new FormData();
    goodFd.append(
      "file",
      new File([Buffer.from("%PDF-1.4\n%resume")], "cv.pdf", {
        type: "application/pdf",
      })
    );
    goodFd.append("title", "SWE Resume");
    goodFd.append("role_category", "Software Engineering");
    goodFd.append("is_default", "true");
    const okRes = await POST(
      new Request("http://localhost:3000/api/resumes", {
        method: "POST",
        body: goodFd,
      })
    );
    expect(okRes.status).toBe(201);
    expect(uploadMock).toHaveBeenCalledTimes(1);
  });

  it("POST /api/tokens and POST /api/v1/extension/applications enforce Bearer auth & reminder creation", async () => {
    const fromMock = vi.fn(() =>
      createQueryStub({
        data: {
          id: "t1",
          user_id: TEST_USER.id,
          name: "Chrome",
          token_prefix: "af_ext_1234567",
        },
      })
    );

    mockRequireApiAuth.mockResolvedValue({
      supabase: { from: fromMock },
      user: TEST_USER,
      errorResponse: null,
    });

    const { POST: createToken } = await import("@/app/api/tokens/route");
    const tokRes = await createToken(
      new Request("http://localhost:3000/api/tokens", {
        method: "POST",
        body: JSON.stringify({ name: "Chrome" }),
      })
    );
    expect(tokRes.status).toBe(201);
    const tokJson = await tokRes.json();
    expect(tokJson.rawToken).toMatch(/^af_ext_[a-f0-9]+$/);

    // Extension ingestion with valid token
    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "integration_tokens") {
        return createQueryStub({
          data: {
            id: "t1",
            user_id: TEST_USER.id,
            name: "Chrome",
            revoked_at: null,
          },
        });
      }
      if (table === "applications") {
        return createQueryStub({
          data: {
            id: "app-ext-1",
            company: "Unstop Partner",
            job_title: "Backend Intern",
            status: "Applied",
            next_follow_up_date: "2026-12-15",
            source: "extension",
          },
        });
      }
      return createQueryStub({ data: null });
    });

    const { POST: ingestExt, GET: verifyExt, OPTIONS } = await import(
      "@/app/api/v1/extension/applications/route"
    );

    const optRes = await OPTIONS(
      new Request("http://localhost:3000/api/v1/extension/applications", {
        method: "OPTIONS",
        headers: { origin: "chrome-extension://abcdef" },
      })
    );
    expect(optRes.status).toBe(204);
    expect(optRes.headers.get("access-control-allow-origin")).toBe(
      "chrome-extension://abcdef"
    );

    const verifyRes = await verifyExt(
      new Request("http://localhost:3000/api/v1/extension/applications", {
        method: "GET",
        headers: { authorization: `Bearer ${tokJson.rawToken}` },
      })
    );
    expect(verifyRes.status).toBe(200);

    const ingestRes = await ingestExt(
      new Request("http://localhost:3000/api/v1/extension/applications", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${tokJson.rawToken}`,
        },
        body: JSON.stringify({
          company: "Unstop Partner",
          job_title: "Backend Intern",
          platform: "Unstop",
          status: "Applied",
          next_follow_up_date: "2026-12-15",
          follow_up_title: "Follow up on submission",
          confirmed_by_user: true,
        }),
      })
    );
    expect(ingestRes.status).toBe(201);
    expect(mockAdminFrom).toHaveBeenCalledWith("follow_ups");
  });

  it("DELETE /api/account requires DELETE confirmation and wipes user data", async () => {
    const signOutMock = vi.fn(async () => ({ error: null }));
    mockRequireApiAuth.mockResolvedValue({
      supabase: {
        from: vi.fn(() => createQueryStub({ data: [{ file_path: "u1/cv.pdf" }] })),
        auth: { signOut: signOutMock },
      },
      user: TEST_USER,
      errorResponse: null,
    });
    mockAdminStorageRemove.mockResolvedValue({ error: null });
    mockAdminDeleteUser.mockResolvedValue({ error: null });

    const { DELETE } = await import("@/app/api/account/route");

    const bad = await DELETE(
      new Request("http://localhost:3000/api/account", {
        method: "DELETE",
        body: JSON.stringify({ confirmation: "NOPE" }),
      })
    );
    expect(bad.status).toBe(400);

    const ok = await DELETE(
      new Request("http://localhost:3000/api/account", {
        method: "DELETE",
        body: JSON.stringify({ confirmation: "DELETE" }),
      })
    );
    expect(ok.status).toBe(200);
    expect(mockAdminStorageRemove).toHaveBeenCalledWith(["u1/cv.pdf"]);
    expect(mockAdminDeleteUser).toHaveBeenCalledWith(TEST_USER.id);
    expect(signOutMock).toHaveBeenCalled();
  });

  it("GET /api/extension/download returns valid ZIP with injected host origin", async () => {
    const { GET } = await import("@/app/api/extension/download/route");
    const res = await GET(
      new Request("http://localhost:3000/api/extension/download", {
        headers: {
          "x-forwarded-host": "applyflow-live.vercel.app",
          "x-forwarded-proto": "https",
        },
      })
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const buf = Buffer.from(await res.arrayBuffer());
    expect(buf.readUInt32LE(0)).toBe(0x04034b50);
  });

  it("GET and PATCH /api/profile fetch, auto-provision, and update user profile", async () => {
    const updateUserMock = vi.fn(async () => ({ error: null }));
    const fromMock = vi.fn(() =>
      createQueryStub({
        data: {
          id: TEST_USER.id,
          email: TEST_USER.email,
          full_name: "Test Student",
          target_role: "Software Engineer",
          experience_level: "Fresh Graduate",
        },
      })
    );

    mockRequireApiAuth.mockResolvedValue({
      supabase: { from: fromMock, auth: { updateUser: updateUserMock } },
      user: TEST_USER,
      errorResponse: null,
    });

    const { GET, PATCH } = await import("@/app/api/profile/route");
    const getRes = await GET();
    expect(getRes.status).toBe(200);

    const patchRes = await PATCH(
      new Request("http://localhost:3000/api/profile", {
        method: "PATCH",
        body: JSON.stringify({
          full_name: "Renuka B",
          target_role: "Full-Stack Engineer",
          experience_level: "Fresh Graduate",
        }),
      })
    );
    expect(patchRes.status).toBe(200);
    expect(updateUserMock).toHaveBeenCalledWith({
      data: { full_name: "Renuka B" },
    });
  });

  it("GET /api/analytics returns real computed metrics from DB rows", async () => {
    const fromMock = vi.fn((table: string) => {
      if (table === "applications") {
        return createQueryStub({
          data: [
            {
              id: "a1",
              status: "Applied",
              platform: "Unstop",
              applied_date: "2026-12-01",
              created_at: "2026-12-01T10:00:00Z",
            },
            {
              id: "a2",
              status: "Interview",
              platform: "Internshala",
              applied_date: "2026-12-02",
              created_at: "2026-12-02T10:00:00Z",
            },
          ],
        });
      }
      return createQueryStub({ data: [] });
    });

    mockRequireApiAuth.mockResolvedValue({
      supabase: { from: fromMock },
      user: TEST_USER,
      errorResponse: null,
    });

    const { GET } = await import("@/app/api/analytics/route");
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.totalApplications).toBe(2);
    expect(body.interviewConversionRate).toBe(50);
  });
});
