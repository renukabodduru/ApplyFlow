import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

/**
 * Fetches JSON from an API route and throws a user-friendly Error on non-2xx responses.
 */
export async function fetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
  fallbackError = "Request failed"
): Promise<T> {
  const res = await fetch(input, init);
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(json.error || fallbackError);
  }
  return json;
}

/**
 * Invalidates all TanStack Query caches affected by pipeline mutations.
 */
export function invalidatePipelineQueries(
  queryClient: QueryClient,
  applicationId?: string
): void {
  queryClient.invalidateQueries({ queryKey: ["applications"] });
  queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  queryClient.invalidateQueries({ queryKey: ["analytics"] });
  queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
  if (applicationId) {
    queryClient.invalidateQueries({
      queryKey: ["application", applicationId],
    });
  }
}

/**
 * Requests a short-lived signed URL for a private resume file and opens it safely.
 */
export async function openResumeSignedUrl(resumeId: string): Promise<void> {
  try {
    const data = await fetchJson<{ url?: string }>(
      `/api/resumes/${resumeId}`,
      undefined,
      "Unable to open resume"
    );
    if (!data.url) {
      throw new Error("Unable to open resume");
    }
    window.open(data.url, "_blank", "noopener,noreferrer");
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Unable to open resume");
  }
}
