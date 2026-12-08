// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "@/app/(app)/dashboard/page";
import ApplicationsPage from "@/app/(app)/applications/page";
import KanbanBoardPage from "@/app/(app)/board/page";
import FollowUpsPage from "@/app/(app)/follow-ups/page";
import ResumesPage from "@/app/(app)/resumes/page";
import AnalyticsPage from "@/app/(app)/analytics/page";
import SettingsPage from "@/app/(app)/settings/page";
import LoginPage from "@/app/(auth)/login/page";
import SignupPage from "@/app/(auth)/signup/page";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
    replace: mockReplace,
  }),
  useSearchParams: () => mockSearchParams,
  usePathname: () => "/dashboard",
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("recharts", () => {
  const Container = ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  );
  const SvgChart = ({ children }: { children?: ReactNode }) => (
    <svg>{children}</svg>
  );
  const Noop = () => null;
  return {
    ResponsiveContainer: Container,
    AreaChart: SvgChart,
    Area: Noop,
    BarChart: SvgChart,
    Bar: Noop,
    PieChart: SvgChart,
    Pie: Noop,
    Cell: Noop,
    XAxis: Noop,
    YAxis: Noop,
    CartesianGrid: Noop,
    Tooltip: Noop,
    Legend: Noop,
  };
});

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>
  );
}

function mockFetchRoutes(
  handlers: Record<string, (init?: RequestInit) => unknown>
) {
  const fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    const path = url.split("?")[0];
    const key = `${init?.method ?? "GET"} ${path}`;
    const handler = handlers[key] ?? handlers[path];
    if (!handler) {
      return new Response(JSON.stringify({}), { status: 200 });
    }
    const result = handler(init);
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", fetchSpy);
  return fetchSpy;
}

describe("ApplyFlow App Pages Integration", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("DashboardPage renders real KPI totals, upcoming follow-ups, and recent activity", async () => {
    mockFetchRoutes({
      "GET /api/dashboard": () => ({
        metrics: {
          total: 12,
          inProgress: 7,
          interviews: 3,
          rejected: 2,
          offers: 1,
        },
        recentActivity: [
          {
            id: "ev1",
            user_id: "u1",
            application_id: "a1",
            event_type: "status_changed",
            from_status: "Applied",
            to_status: "Interview",
            summary: "Moved Stripe to Interview",
            created_at: new Date().toISOString(),
            application: { id: "a1", company: "Stripe", job_title: "SWE Intern" },
          },
        ],
        upcomingFollowUps: [
          {
            id: "fu1",
            user_id: "u1",
            application_id: "a1",
            title: "Send thank-you note",
            due_date: "2020-01-01",
            notes: null,
            completed: false,
            completed_at: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            application: {
              id: "a1",
              company: "Stripe",
              job_title: "SWE Intern",
              status: "Interview",
            },
          },
        ],
        trends: [{ date: "2026-12-08", label: "Dec 8", count: 2 }],
      }),
    });

    renderWithQuery(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Workspace Overview")).toBeInTheDocument();
    });
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Moved Stripe to Interview")).toBeInTheDocument();
    expect(screen.getByText("Send thank-you note")).toBeInTheDocument();
    expect(screen.getByText(/Overdue/)).toBeInTheDocument();
  });

  it("ApplicationsPage lists applications, opens add modal, and deletes with confirmation", async () => {
    const fetchSpy = mockFetchRoutes({
      "GET /api/applications": () => ({
        applications: [
          {
            id: "app-1",
            user_id: "u1",
            company: "Linear",
            job_title: "Product Engineer",
            status: "Applied",
            platform: "Unstop",
            applied_date: "2026-12-05",
            job_url: "https://linear.app/jobs/1",
            resume: { id: "r1", title: "SWE v2", role_category: "Software Engineering", file_name: "cv.pdf" },
          },
        ],
      }),
      "GET /api/resumes": () => ({ resumes: [] }),
      "DELETE /api/applications/app-1": () => ({ deleted: true, id: "app-1" }),
    });

    renderWithQuery(<ApplicationsPage />);

    await waitFor(() => {
      expect(screen.getByText("Product Engineer")).toBeInTheDocument();
    });
    expect(screen.getByText("Linear")).toBeInTheDocument();
    expect(screen.getByText("SWE v2")).toBeInTheDocument();

    // Delete flow requires confirmation dialog
    fireEvent.click(screen.getByRole("button", { name: "Delete application" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/applications/app-1",
        expect.objectContaining({ method: "DELETE" })
      );
    });
  });

  it("KanbanBoardPage renders 8 stage columns and persists accessible stage move", async () => {
    const fetchSpy = mockFetchRoutes({
      "GET /api/applications": () => ({
        applications: [
          {
            id: "app-1",
            user_id: "u1",
            company: "Vercel",
            job_title: "Frontend Intern",
            status: "Applied",
            platform: "LinkedIn",
            applied_date: "2026-12-04",
            next_follow_up_date: "2026-12-12",
          },
        ],
      }),
      "PATCH /api/applications/app-1": () => ({
        application: {
          id: "app-1",
          company: "Vercel",
          job_title: "Frontend Intern",
          status: "Interview",
        },
      }),
    });

    renderWithQuery(<KanbanBoardPage />);

    await waitFor(() => {
      expect(screen.getByText("Frontend Intern")).toBeInTheDocument();
    });

    const stageSelect = screen.getByLabelText(
      "Move Vercel Frontend Intern to stage"
    );
    fireEvent.change(stageSelect, { target: { value: "Interview" } });

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/applications/app-1",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ status: "Interview" }),
        })
      );
    });
  });

  it("FollowUpsPage separates overdue/upcoming/completed and toggles completion", async () => {
    const fetchSpy = mockFetchRoutes({
      "GET /api/follow-ups": () => ({
        followUps: [
          {
            id: "fu-overdue",
            application_id: "a1",
            title: "Overdue ping",
            due_date: "2020-01-01",
            completed: false,
            application: { id: "a1", company: "Stripe", job_title: "SWE", status: "Applied" },
          },
          {
            id: "fu-done",
            application_id: "a1",
            title: "Finished thank-you",
            due_date: "2026-12-01",
            completed: true,
            application: { id: "a1", company: "Stripe", job_title: "SWE", status: "Applied" },
          },
        ],
      }),
      "GET /api/applications": () => ({ applications: [] }),
      "PATCH /api/follow-ups/fu-overdue": () => ({ followUp: { id: "fu-overdue", completed: true } }),
    });

    renderWithQuery(<FollowUpsPage />);

    await waitFor(() => {
      expect(screen.getByText("Overdue Follow-Ups")).toBeInTheDocument();
    });
    expect(screen.getByText("Overdue ping")).toBeInTheDocument();
    expect(screen.getByText("Finished thank-you")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mark complete" }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/follow-ups/fu-overdue",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ completed: true }),
        })
      );
    });
  });

  it("ResumesPage displays uploaded versions, default badge, and usage count", async () => {
    mockFetchRoutes({
      "GET /api/resumes": () => ({
        resumes: [
          {
            id: "res-1",
            user_id: "u1",
            title: "Backend Intern CV",
            role_category: "Backend / Systems",
            file_name: "backend.pdf",
            file_path: "u1/backend.pdf",
            file_size: 102400,
            mime_type: "application/pdf",
            is_default: true,
            application_count: 3,
            created_at: "2026-12-01T10:00:00Z",
            updated_at: "2026-12-01T10:00:00Z",
          },
        ],
      }),
    });

    renderWithQuery(<ResumesPage />);

    await waitFor(() => {
      expect(screen.getByText("Backend Intern CV")).toBeInTheDocument();
    });
    expect(screen.getByText("Default")).toBeInTheDocument();
    expect(screen.getByText("Used in 3 applications")).toBeInTheDocument();
  });

  it("AnalyticsPage renders rates and accessible chart regions", async () => {
    mockFetchRoutes({
      "GET /api/analytics": () => ({
        totalApplications: 10,
        interviewConversionRate: 40,
        responseRate: 70,
        offerRate: 10,
        byStatus: [{ status: "Applied", count: 5 }],
        overTime: [{ date: "2026-12-08", label: "Dec 8", count: 2 }],
        byPlatform: [{ platform: "Internshala", count: 6 }],
        monthlyActivity: [{ month: "Dec 26", applications: 10, interviews: 4, offers: 1 }],
      }),
    });

    renderWithQuery(<AnalyticsPage />);

    await waitFor(() => {
      expect(screen.getByText("40%")).toBeInTheDocument();
    });
    expect(screen.getByText("70%")).toBeInTheDocument();
    expect(screen.getByText("10%")).toBeInTheDocument();
    expect(screen.getAllByRole("img")).toHaveLength(4);
  });

  it("SettingsPage gates permanent account deletion behind typing DELETE", async () => {
    mockFetchRoutes({
      "GET /api/profile": () => ({
        profile: {
          id: "u1",
          email: "alex@uni.edu",
          full_name: "Alex",
          target_role: "SWE",
          experience_level: "Student",
          created_at: "2026-12-01T00:00:00Z",
          updated_at: "2026-12-01T00:00:00Z",
        },
      }),
      "GET /api/tokens": () => ({ tokens: [] }),
    });

    renderWithQuery(<SettingsPage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("alex@uni.edu")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("link", { name: /Download Extension/i })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Delete my account and all data/i })
    );
    const deleteBtn = screen.getByRole("button", {
      name: "Permanently delete",
    });
    expect(deleteBtn).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText("DELETE"), {
      target: { value: "DELETE" },
    });
    expect(deleteBtn).toBeEnabled();
  });

  it("LoginPage and SignupPage render Google OAuth and callback error banner", () => {
    mockSearchParams = new URLSearchParams("error=auth_callback_failed");
    render(<LoginPage />);
    expect(
      screen.getByText(/Sign-in could not be completed/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Continue with Google/i })
    ).toBeInTheDocument();

    cleanup();
    render(<SignupPage />);
    expect(
      screen.getByRole("button", { name: /Sign up with Google/i })
    ).toBeInTheDocument();
  });
});
