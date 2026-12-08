// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Briefcase } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ExtensionManualCard } from "@/components/extension/extension-manual-card";
import { AuthRedirectListener } from "@/components/auth/auth-redirect-listener";
import { APPLICATION_STATUSES } from "@/types/database";

const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    refresh: mockRefresh,
  }),
  usePathname: () => "/",
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockGetSession = vi.fn();
const mockUnsubscribe = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getSession: mockGetSession,
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: mockUnsubscribe } },
      }),
    },
  }),
}));

describe("ApplyFlow UI Components", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    window.location.hash = "";
  });

  it("renders StatusBadge for all 8 pipeline statuses", () => {
    for (const status of APPLICATION_STATUSES) {
      const { unmount } = render(<StatusBadge status={status} />);
      expect(screen.getByText(status)).toBeInTheDocument();
      unmount();
    }
  });

  it("renders EmptyState with title, description, and action", () => {
    render(
      <EmptyState
        icon={Briefcase}
        title="No applications"
        description="Start adding roles."
        action={<button type="button">Add Role</button>}
      />
    );
    expect(screen.getByText("No applications")).toBeInTheDocument();
    expect(screen.getByText("Start adding roles.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Role" })).toBeInTheDocument();
  });

  it("handles ConfirmDialog confirm, cancel, and Escape key", () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <ConfirmDialog
        open={true}
        onClose={onClose}
        onConfirm={onConfirm}
        title="Delete application"
        description="This action cannot be undone."
      />
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("renders ExtensionManualCard with download link and copyable browser URLs", async () => {
    const writeText = vi.fn(async () => {});
    Object.assign(navigator, {
      clipboard: { writeText },
    });

    render(<ExtensionManualCard showConnectLink />);
    const downloadLink = screen.getByRole("link", {
      name: /Download Extension/i,
    });
    expect(downloadLink).toHaveAttribute("href", "/api/extension/download");

    fireEvent.click(screen.getByRole("button", { name: "chrome://extensions" }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("chrome://extensions");
    });
    expect(screen.getByText(/Internshala/i)).toBeInTheDocument();
  });

  it("AuthRedirectListener redirects to /dashboard when OAuth hash session is present", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "sb_publishable_demo";
    window.location.hash = "#access_token=abc&refresh_token=def";
    mockGetSession.mockResolvedValue({
      data: { session: { user: { id: "u1" } } },
    });

    render(<AuthRedirectListener />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/dashboard");
    });
  });
});
