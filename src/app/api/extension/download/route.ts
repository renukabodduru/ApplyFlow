import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { createZipBuffer, type ZipEntryInput } from "@/lib/zip/create-zip";

const EXTENSION_FILES = [
  "manifest.json",
  "applyflow-bridge.js",
  "background.js",
  "content.js",
  "popup.html",
  "popup.css",
  "popup.js",
  "README.md",
  "icons/icon-16.png",
  "icons/icon-48.png",
  "icons/icon-128.png",
];

function resolveRequestOrigin(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();

  if (host) {
    const proto =
      forwardedProto ||
      (host.startsWith("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https");
    const candidate = `${proto}://${host}`;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Fallback below
    }
  }

  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
}

export async function GET(request: Request) {
  const extensionRoot = path.join(process.cwd(), "extension");
  if (!fs.existsSync(extensionRoot)) {
    return NextResponse.json(
      { error: "Extension package files not found on server." },
      { status: 404 }
    );
  }

  const origin = resolveRequestOrigin(request);
  const entries: ZipEntryInput[] = [];

  for (const relPath of EXTENSION_FILES) {
    const absPath = path.join(extensionRoot, relPath);
    if (!fs.existsSync(absPath)) continue;

    let fileBuf = fs.readFileSync(absPath);

    // Pre-configure DEFAULT_BASE_URL for the site the user downloaded from
    if (relPath === "background.js" || relPath === "popup.js") {
      const updatedText = fileBuf
        .toString("utf8")
        .replace(
          'const DEFAULT_BASE_URL = "http://localhost:3000";',
          `const DEFAULT_BASE_URL = ${JSON.stringify(origin)};`
        );
      fileBuf = Buffer.from(updatedText, "utf8");
    }

    entries.push({
      name: `applyflow-extension/${relPath}`,
      data: fileBuf,
    });
  }

  const zipBuffer = createZipBuffer(entries);

  return new NextResponse(new Uint8Array(zipBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="applyflow-extension.zip"',
      "Content-Length": String(zipBuffer.length),
      "Cache-Control": "no-store",
    },
  });
}
