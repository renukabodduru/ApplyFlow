"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  FolderOpen,
  Puzzle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function ExtensionManualCard({
  showConnectLink = false,
}: {
  showConnectLink?: boolean;
}) {
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  async function copyText(value: string) {
    await navigator.clipboard.writeText(value);
    setCopiedUrl(value);
    toast.success(`Copied ${value}`);
    setTimeout(() => setCopiedUrl(null), 1800);
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Puzzle className="h-4 w-4 text-orange-500" />
            <CardTitle>Extension Setup Manual (Free, No Web Store Fee)</CardTitle>
          </div>
          <CardDescription className="mt-1">
            Download the pre-configured extension package and install it in Chrome or Edge in under 60 seconds.
          </CardDescription>
        </div>

        <a
          href="/api/extension/download"
          download="applyflow-extension.zip"
          className="inline-flex h-9.5 shrink-0 items-center gap-2 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white shadow-xs hover:bg-zinc-800 transition-colors"
        >
          <Download className="h-4 w-4" />
          Download Extension (.zip)
        </a>
      </CardHeader>

      <CardContent className="space-y-5">
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <li className="rounded-xl border border-stone-200/85 bg-[#FAF9F7] p-4 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-xs font-semibold text-white">
                1
              </span>
              <h3 className="text-sm font-semibold text-zinc-900">
                Download &amp; Unzip
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-zinc-600">
              Click <strong>Download Extension (.zip)</strong> above, then right-click{" "}
              <code className="rounded bg-white px-1 py-0.5 font-mono">
                applyflow-extension.zip
              </code>{" "}
              and choose <strong>Extract All</strong>. It is already pre-configured for this site&apos;s URL.
            </p>
          </li>

          <li className="rounded-xl border border-stone-200/85 bg-[#FAF9F7] p-4 space-y-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-xs font-semibold text-white">
                2
              </span>
              <h3 className="text-sm font-semibold text-zinc-900">
                Open Extensions &amp; Turn On Developer Mode
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-zinc-600">
              Paste one of these into your browser address bar, then toggle{" "}
              <strong>Developer mode</strong> ON (top-right):
            </p>
            <div className="flex flex-wrap gap-2">
              {["chrome://extensions", "edge://extensions"].map((addr) => (
                <Button
                  key={addr}
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => copyText(addr)}
                  className="h-7 px-2.5 text-xs font-mono"
                >
                  {copiedUrl === addr ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3 text-zinc-400" />
                  )}
                  {addr}
                </Button>
              ))}
            </div>
          </li>

          <li className="rounded-xl border border-stone-200/85 bg-[#FAF9F7] p-4 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-xs font-semibold text-white">
                3
              </span>
              <h3 className="text-sm font-semibold text-zinc-900">
                Click &ldquo;Load unpacked&rdquo;
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-zinc-600">
              Click{" "}
              <span className="inline-flex items-center gap-1 font-medium text-zinc-800">
                <FolderOpen className="h-3.5 w-3.5 text-orange-500" />
                Load unpacked
              </span>{" "}
              and select the extracted{" "}
              <code className="rounded bg-white px-1 py-0.5 font-mono">
                applyflow-extension
              </code>{" "}
              folder (the folder containing{" "}
              <code className="rounded bg-white px-1 py-0.5 font-mono">
                manifest.json
              </code>
              ). Pin it from your browser&apos;s puzzle icon.
            </p>
          </li>

          <li className="rounded-xl border border-stone-200/85 bg-[#FAF9F7] p-4 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-xs font-semibold text-white">
                4
              </span>
              <h3 className="text-sm font-semibold text-zinc-900">
                1-Click Connect &amp; Capture Jobs
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-zinc-600">
              Click{" "}
              {showConnectLink ? (
                <a
                  href="/connect-extension"
                  className="font-semibold text-orange-600 underline-offset-2 hover:underline"
                >
                  1-Click Connect Extension
                </a>
              ) : (
                <strong>Authorize &amp; Connect Extension</strong>
              )}{" "}
              (or open the extension icon → <strong>Connect ApplyFlow Account</strong>). Then apply on Unstop or LinkedIn—confirm the popup card &amp; reminder date to save automatically.
            </p>
          </li>
        </ol>

        <div className="flex flex-col gap-2 rounded-xl border border-stone-200/80 bg-white p-3.5 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-orange-500" />
            <span>
              <strong>Supported platforms:</strong> Unstop, Internshala, LinkedIn, Indeed, Wellfound, Greenhouse, Lever, and Workday.
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium shrink-0">
            <ShieldCheck className="h-4 w-4" />
            No passwords or browsing history collected
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
