"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Puzzle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ExtensionManualCard } from "@/components/extension/extension-manual-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ConnectExtensionPage() {
  const [status, setStatus] = useState<
    "idle" | "connecting" | "connected" | "no_extension" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [fallbackToken, setFallbackToken] = useState<string | null>(null);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.source !== window || event.origin !== window.location.origin) {
        return;
      }
      if (event.data?.type === "APPLYFLOW_EXTENSION_CONNECTED") {
        if (event.data.ok) {
          setStatus("connected");
          setFallbackToken(null);
          toast.success("Browser extension connected!");
        } else {
          setStatus("error");
          setErrorMessage(
            event.data.error || "Extension could not save the connection."
          );
        }
      }
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  async function handleAuthorize() {
    setStatus("connecting");
    setErrorMessage("");

    try {
      const res = await fetch("/api/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `Browser Extension (${new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })})`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.rawToken) {
        throw new Error(json.error || "Failed to authorize extension.");
      }

      const rawToken = json.rawToken as string;
      let acked = false;

      const ackListener = (event: MessageEvent) => {
        if (
          event.source === window &&
          event.origin === window.location.origin &&
          event.data?.type === "APPLYFLOW_EXTENSION_CONNECTED"
        ) {
          acked = true;
        }
      };
      window.addEventListener("message", ackListener);

      window.postMessage(
        {
          type: "APPLYFLOW_EXTENSION_CONNECT",
          token: rawToken,
          baseUrl: window.location.origin,
        },
        window.location.origin
      );

      // Give the extension bridge script a short moment to reply
      setTimeout(() => {
        window.removeEventListener("message", ackListener);
        if (!acked) {
          setFallbackToken(rawToken);
          setStatus("no_extension");
        }
      }, 1200);
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        err instanceof Error ? err.message : "Could not connect extension."
      );
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4 animate-fade-up">
      <Card className="shadow-[0_12px_36px_-16px_rgba(24,24,27,0.08)]">
        <CardHeader>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-orange-200 bg-orange-50 text-orange-600">
            <Puzzle className="h-5 w-5" />
          </div>
          <CardTitle className="mt-3 text-xl">
            Connect ApplyFlow Browser Extension
          </CardTitle>
          <CardDescription>
            Link the Chrome/Edge extension to your signed-in ApplyFlow account in one click—no manual API key copying required.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {status === "connected" ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-emerald-800 font-semibold">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Extension Connected!
              </div>
              <p className="text-sm text-emerald-900/90">
                Your browser extension is now linked to your ApplyFlow workspace. You can close this tab and visit Unstop, LinkedIn, or any supported job site.
              </p>
              <div className="pt-1 flex gap-2.5">
                <Link
                  href="/dashboard"
                  className="inline-flex h-9.5 items-center rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800"
                >
                  Go to Dashboard
                </Link>
                <Link
                  href="/settings"
                  className="inline-flex h-9.5 items-center rounded-xl border border-stone-200 bg-white px-4 text-sm font-medium text-zinc-700 hover:bg-stone-50"
                >
                  Manage in Settings
                </Link>
              </div>
            </div>
          ) : status === "no_extension" ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3 text-sm text-amber-950">
              <p className="font-semibold">
                Extension didn&apos;t respond on this tab
              </p>
              <p className="text-xs leading-relaxed text-amber-900">
                Make sure you reloaded the extension in{" "}
                <code className="rounded bg-white px-1 py-0.5 font-mono">
                  chrome://extensions
                </code>{" "}
                after the latest update, then refresh this page and click Retry. Or paste this token in the extension Settings:
              </p>
              {fallbackToken ? (
                <code className="block overflow-x-auto rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs font-mono text-zinc-900">
                  {fallbackToken}
                </code>
              ) : null}
              <Button variant="secondary" onClick={() => window.location.reload()}>
                <RefreshCw className="h-4 w-4" />
                Refresh & Retry
              </Button>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-4 space-y-2 text-xs text-zinc-600">
                <p className="flex items-center gap-2 font-medium text-zinc-800">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  What this connection allows:
                </p>
                <ul className="list-disc list-inside space-y-1 pl-1">
                  <li>
                    Saves job applications you explicitly confirm from supported sites (Unstop, Internshala, LinkedIn, Indeed, Greenhouse, Lever, Workday).
                  </li>
                  <li>
                    Creates follow-up reminders you choose on submission.
                  </li>
                  <li>
                    Never reads passwords, cookies, or unrelated browser tabs. You can revoke access anytime in Settings.
                  </li>
                </ul>
              </div>

              {status === "error" && errorMessage ? (
                <p className="text-sm text-rose-600">{errorMessage}</p>
              ) : null}

              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="accent"
                  size="lg"
                  onClick={handleAuthorize}
                  disabled={status === "connecting"}
                >
                  {status === "connecting" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Connecting extension...
                    </>
                  ) : (
                    "Authorize & Connect Extension"
                  )}
                </Button>
                <Link
                  href="/settings"
                  className="text-sm font-medium text-zinc-500 hover:text-zinc-900"
                >
                  Cancel
                </Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <ExtensionManualCard />
    </div>
  );
}
