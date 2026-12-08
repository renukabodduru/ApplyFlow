// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const CONTENT_SCRIPT = fs.readFileSync(
  path.resolve(import.meta.dirname, "../content.js"),
  "utf8"
);

type MessageHandler = (
  message: { type: string },
  sender: unknown,
  sendResponse: (res: Record<string, unknown>) => void
) => void;

function loadContentScriptOnUrl(fullUrl: string): MessageHandler {
  let registeredHandler: MessageHandler | null = null;
  vi.stubGlobal("chrome", {
    runtime: {
      onMessage: {
        addListener: (fn: MessageHandler) => {
          registeredHandler = fn;
        },
      },
      sendMessage: vi.fn(),
    },
  });

  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: new URL(fullUrl),
  });

  new Function(CONTENT_SCRIPT)();

  if (!registeredHandler) {
    throw new Error("content.js did not register EXTRACT_JOB_DETAILS listener");
  }
  return registeredHandler;
}

describe("ApplyFlow Browser Extension Content Extractor", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    document.head.innerHTML = "";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("extracts Internshala internship title, company, location, and submission confirmation", () => {
    document.body.innerHTML = `
      <div class="profile_on_detail_page">Full Stack Development Intern</div>
      <div class="company_name"><a>Acme Labs India</a></div>
      <div id="location_names"><span>Bengaluru</span></div>
      <div class="internship_details">Build TypeScript and Next.js features.</div>
      <button disabled>Applied</button>
    `;

    // Ensure password fields on page are never collected
    document.body.innerHTML += `<input type="password" value="super-secret-pw" />`;

    const handler = loadContentScriptOnUrl(
      "https://internshala.com/internship/detail/full-stack-intern"
    );
    let extracted: Record<string, unknown> = {};
    handler({ type: "EXTRACT_JOB_DETAILS" }, {}, (res) => {
      extracted = res;
    });

    expect(extracted.supported).toBe(true);
    expect(extracted.platform).toBe("Internshala");
    expect(extracted.job_title).toBe("Full Stack Development Intern");
    expect(extracted.company).toBe("Acme Labs India");
    expect(extracted.location).toBe("Bengaluru");
    expect(extracted.status).toBe("Applied");
    expect(extracted.submissionDetected).toBe(true);
    expect(JSON.stringify(extracted)).not.toContain("super-secret-pw");
  });

  it("extracts JSON-LD JobPosting metadata cleanly on Unstop pages", () => {
    const ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({
      "@type": "JobPosting",
      title: "Software Engineer Intern",
      hiringOrganization: { name: "Razorpay" },
      jobLocation: {
        address: {
          addressLocality: "Bengaluru",
          addressCountry: "IN",
        },
      },
      description: "<p>Work on payment APIs.</p>",
    });
    document.head.appendChild(ld);
    document.body.innerHTML = `<main><section>Apply now</section></main>`;

    const handler = loadContentScriptOnUrl(
      "https://unstop.com/internships/swe-intern-123"
    );
    let extracted: Record<string, unknown> = {};
    handler({ type: "EXTRACT_JOB_DETAILS" }, {}, (res) => {
      extracted = res;
    });

    expect(extracted.supported).toBe(true);
    expect(extracted.platform).toBe("Unstop");
    expect(extracted.job_title).toBe("Software Engineer Intern");
    expect(extracted.company).toBe("Razorpay");
    expect(extracted.location).toBe("Bengaluru, IN");
    expect(extracted.status).toBe("Saved");
    expect(extracted.submissionDetected).toBe(false);
  });
});
