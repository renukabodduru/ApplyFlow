import { afterEach, describe, expect, it } from "vitest";
import {
  getSupabaseConfig,
  isSupabaseAdminConfigured,
} from "../config";

describe("Supabase Config Normalization", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("strips accidental /rest/v1/ suffix and trailing slashes from URL", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL =
      "https://demo-ref.supabase.co/rest/v1/";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "sb_publishable_123";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_456";

    const cfg = getSupabaseConfig();
    expect(cfg.url).toBe("https://demo-ref.supabase.co");
    expect(cfg.isConfigured).toBe(true);
    expect(isSupabaseAdminConfigured()).toBe(true);
  });

  it("marks placeholder credentials as unconfigured", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL =
      "https://your-project-ref.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "your-supabase-anon-key";

    const cfg = getSupabaseConfig();
    expect(cfg.isConfigured).toBe(false);
    expect(isSupabaseAdminConfigured()).toBe(false);
  });
});
