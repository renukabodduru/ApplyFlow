/**
 * ApplyFlow Content Script
 *
 * Privacy guarantee:
 * - Only inspects public job listing metadata & visible submission confirmation UI
 *   on supported job platforms.
 * - Never reads password inputs, cookies, or unrelated browsing data.
 * - Never auto-saves without explicit user confirmation.
 */

(function () {
  const BANNER_ID = "applyflow-extension-banner-host";
  let lastSavedUrl = "";
  let bannerDismissedForUrl = "";

  function cleanText(value) {
    return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  }

  function firstText(selectors) {
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) {
        const txt = cleanText(el.textContent);
        if (txt) return txt;
      }
    }
    return "";
  }

  function detectPlatform(hostname) {
    if (hostname.includes("unstop.com")) return "Unstop";
    if (hostname.includes("internshala.com")) return "Internshala";
    if (hostname.includes("linkedin.com")) return "LinkedIn";
    if (hostname.includes("indeed.com")) return "Indeed";
    if (hostname.includes("wellfound.com")) return "Wellfound";
    if (hostname.includes("greenhouse.io")) return "Company Website";
    if (hostname.includes("lever.co")) return "Company Website";
    if (hostname.includes("myworkdayjobs.com")) return "Company Website";
    return "Other";
  }

  function parseJsonLdJobPosting() {
    const scripts = document.querySelectorAll(
      'script[type="application/ld+json"]'
    );
    for (const script of scripts) {
      try {
        const parsed = JSON.parse(script.textContent || "");
        const items = Array.isArray(parsed)
          ? parsed
          : parsed && Array.isArray(parsed["@graph"])
          ? parsed["@graph"]
          : [parsed];

        for (const item of items) {
          if (!item || typeof item !== "object") continue;
          const typeVal = item["@type"];
          const isJob =
            typeVal === "JobPosting" ||
            (Array.isArray(typeVal) && typeVal.includes("JobPosting"));
          if (!isJob) continue;

          const title = cleanText(item.title);
          const company = cleanText(
            item.hiringOrganization && item.hiringOrganization.name
          );
          let location = "";
          const jobLoc = Array.isArray(item.jobLocation)
            ? item.jobLocation[0]
            : item.jobLocation;
          if (jobLoc && jobLoc.address) {
            const addr = jobLoc.address;
            location = [
              addr.addressLocality,
              addr.addressRegion,
              addr.addressCountry,
            ]
              .map(cleanText)
              .filter(Boolean)
              .join(", ");
          }
          const description = cleanText(
            String(item.description || "").replace(/<[^>]+>/g, " ")
          ).slice(0, 3000);

          return { title, company, location, description };
        }
      } catch {
        // Ignore malformed JSON-LD blocks
      }
    }
    return null;
  }

  function isSupportedJobPage() {
    const host = window.location.hostname.toLowerCase();
    const path = window.location.pathname.toLowerCase();

    if (host.includes("unstop.com")) {
      return (
        path.includes("/jobs/") ||
        path.includes("/internships/") ||
        path.includes("/o/") ||
        path.includes("/hiring") ||
        Boolean(parseJsonLdJobPosting())
      );
    }
    if (host.includes("internshala.com")) {
      return (
        path.includes("/internship/detail") ||
        path.includes("/job/detail") ||
        path.includes("/internships/") ||
        path.includes("/jobs/") ||
        path.includes("/application/") ||
        Boolean(parseJsonLdJobPosting())
      );
    }
    if (host.includes("linkedin.com")) return path.includes("/jobs");
    if (host.includes("indeed.com")) {
      return (
        path.includes("/viewjob") ||
        path.includes("/jobs") ||
        window.location.search.includes("vjk=")
      );
    }
    if (host.includes("wellfound.com")) return path.includes("/jobs");
    if (
      host.includes("greenhouse.io") ||
      host.includes("lever.co") ||
      host.includes("myworkdayjobs.com")
    ) {
      return true;
    }
    return Boolean(parseJsonLdJobPosting());
  }

  function detectSubmissionConfirmation() {
    const host = window.location.hostname.toLowerCase();
    const bodyText = cleanText(
      document.body
        ? (document.body.innerText || document.body.textContent || "").slice(
            0,
            12000
          )
        : ""
    ).toLowerCase();

    const patterns = [
      "application submitted",
      "successfully applied",
      "you have applied",
      "you've applied",
      "thank you for applying",
      "thanks for applying",
      "application received",
      "your application has been sent",
      "already applied",
      "applied successfully",
    ];

    if (patterns.some((p) => bodyText.includes(p))) {
      return true;
    }

    if (host.includes("unstop.com")) {
      const btnText = firstText([
        "button[disabled]",
        ".applied_btn",
        "[class*='applied']",
      ]).toLowerCase();
      if (btnText === "applied" || btnText.includes("already applied")) {
        return true;
      }
    }

    if (host.includes("internshala.com")) {
      const internshalaStatus = firstText([
        "#already_applied",
        ".already_applied",
        ".applied_button",
        ".application_submitted_heading",
        "button[disabled]",
      ]).toLowerCase();
      if (
        internshalaStatus.includes("applied") ||
        internshalaStatus.includes("application has been submitted")
      ) {
        return true;
      }
    }

    if (host.includes("linkedin.com")) {
      const appliedEl = firstText([
        ".jobs-s-apply--fadein",
        ".artdeco-inline-feedback--success",
      ]).toLowerCase();
      if (appliedEl.includes("applied")) return true;
    }

    return false;
  }

  function extractJobDetails() {
    const host = window.location.hostname.toLowerCase();
    const platform = detectPlatform(host);
    const jsonLd = parseJsonLdJobPosting();

    let jobTitle = jsonLd?.title || "";
    let company = jsonLd?.company || "";
    let location = jsonLd?.location || "";
    let jobDescription = jsonLd?.description || "";

    if (host.includes("unstop.com")) {
      jobTitle =
        jobTitle ||
        firstText([
          "h1",
          "[class*='opportunity-title']",
          ".cptn h1",
        ]);
      company =
        company ||
        firstText([
          "a[href*='/c/']",
          "[class*='organisation']",
          "[class*='organization']",
          "h1 + div",
          "h1 + p",
        ]);
      location =
        location ||
        firstText(["[class*='location']", "[data-testid='location']"]);
      jobDescription =
        jobDescription ||
        firstText(["[class*='description']", "main section"]).slice(0, 3000);
    } else if (host.includes("internshala.com")) {
      jobTitle =
        jobTitle ||
        firstText([
          ".profile_on_detail_page",
          ".heading_4_5.profile",
          ".internship_meta h1",
          "h1",
        ]);
      company =
        company ||
        firstText([
          ".company_name a",
          ".company_name",
          ".link_display_like_text",
        ]);
      location =
        location ||
        firstText([
          "#location_names span",
          "#location_names a",
          ".location_link",
        ]);
      jobDescription =
        jobDescription ||
        firstText([
          ".internship_details",
          ".text-container",
          ".about_company_text_container",
        ]).slice(0, 3000);
    } else if (host.includes("linkedin.com")) {
      jobTitle =
        jobTitle ||
        firstText([
          ".job-details-jobs-unified-top-card__job-title h1",
          ".jobs-unified-top-card__job-title",
          "h1",
        ]);
      company =
        company ||
        firstText([
          ".job-details-jobs-unified-top-card__company-name a",
          ".job-details-jobs-unified-top-card__company-name",
          ".jobs-unified-top-card__company-name a",
        ]);
      location =
        location ||
        firstText([
          ".job-details-jobs-unified-top-card__primary-description-container span",
          ".jobs-unified-top-card__bullet",
        ]);
      jobDescription =
        jobDescription ||
        firstText([".jobs-description__content", "#job-details"]).slice(
          0,
          3000
        );
    } else if (host.includes("greenhouse.io")) {
      jobTitle = jobTitle || firstText(["h1.app-title", "h1"]);
      company =
        company ||
        firstText([".company-name"]) ||
        cleanText(document.title.split(" at ").pop() || "");
      location = location || firstText([".location"]);
      jobDescription =
        jobDescription || firstText(["#content"]).slice(0, 3000);
    } else if (host.includes("lever.co")) {
      jobTitle = jobTitle || firstText([".posting-headline h2", "h1", "h2"]);
      company =
        company ||
        cleanText(document.title.split(" - ")[0] || "");
      location =
        location || firstText([".posting-categories .location"]);
    } else {
      jobTitle = jobTitle || firstText(["h1"]);
      const ogTitle =
        document
          .querySelector('meta[property="og:title"]')
          ?.getAttribute("content") || "";
      if (!jobTitle && ogTitle) {
        jobTitle = cleanText(ogTitle);
      }
      const ogSite =
        document
          .querySelector('meta[property="og:site_name"]')
          ?.getAttribute("content") || "";
      if (!company && ogSite && ogSite.toLowerCase() !== platform.toLowerCase()) {
        company = cleanText(ogSite);
      }
    }

    const submissionDetected = detectSubmissionConfirmation();
    const uncertainFields = [];
    if (!company) uncertainFields.push("company");
    if (!jobTitle) uncertainFields.push("job_title");

    return {
      supported: isSupportedJobPage(),
      platform,
      company,
      job_title: jobTitle,
      location,
      job_url: window.location.href,
      job_description: jobDescription,
      status: submissionDetected ? "Applied" : "Saved",
      submissionDetected,
      uncertainFields,
    };
  }

  function removeBanner() {
    const existing = document.getElementById(BANNER_ID);
    if (existing) existing.remove();
  }

  function showConfirmationBanner(details) {
    if (
      lastSavedUrl === details.job_url ||
      bannerDismissedForUrl === details.job_url
    ) {
      return;
    }
    if (document.getElementById(BANNER_ID)) return;

    const host = document.createElement("div");
    host.id = BANNER_ID;
    host.style.cssText =
      "position:fixed;bottom:20px;right:20px;z-index:2147483647;font-family:system-ui,-apple-system,sans-serif;";
    const shadow = host.attachShadow({ mode: "closed" });

    const style = document.createElement("style");
    style.textContent = `
      .card {
        width: 320px;
        background: #ffffff;
        color: #18181b;
        border: 1px solid #e7e5e4;
        border-radius: 16px;
        box-shadow: 0 16px 40px -12px rgba(24,24,27,0.22);
        padding: 14px 16px;
        font-size: 13px;
      }
      .top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .brand { display: flex; align-items: center; gap: 7px; font-weight: 600; font-size: 12px; color: #ea580c; }
      .dot { width: 8px; height: 8px; border-radius: 999px; background: #f97316; }
      .close { background: none; border: none; color: #71717a; cursor: pointer; font-size: 16px; line-height: 1; padding: 2px 4px; }
      .title { margin: 8px 0 2px; font-weight: 600; color: #18181b; }
      .sub { margin: 0 0 10px; font-size: 12px; color: #52525b; }
      .actions { display: flex; gap: 8px; }
      .reminder-row {
        display: flex; align-items: center; gap: 7px; margin: 0 0 10px;
        font-size: 12px; color: #3f3f46; background: #faf9f7;
        border: 1px solid #e7e5e4; border-radius: 10px; padding: 7px 10px;
      }
      .reminder-row input[type="date"] {
        margin-left: auto; border: 1px solid #e7e5e4; border-radius: 6px;
        padding: 2px 6px; font-size: 11px; color: #18181b; background: #fff;
      }
      .btn-save {
        flex: 1; background: #f97316; color: #fff; border: none; border-radius: 10px;
        padding: 8px 12px; font-size: 12px; font-weight: 600; cursor: pointer;
      }
      .btn-save:hover { background: #ea580c; }
      .btn-save:disabled { opacity: 0.6; cursor: wait; }
      .msg { margin-top: 8px; font-size: 11px; color: #52525b; }
      .err { color: #be123c; }
      .ok { color: #047857; }
    `;

    const card = document.createElement("div");
    card.className = "card";

    const top = document.createElement("div");
    top.className = "top";
    const brand = document.createElement("div");
    brand.className = "brand";
    const dot = document.createElement("span");
    dot.className = "dot";
    const brandText = document.createElement("span");
    brandText.textContent = `ApplyFlow • ${details.platform} Detected`;
    brand.append(dot, brandText);

    const closeBtn = document.createElement("button");
    closeBtn.className = "close";
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Dismiss");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => {
      bannerDismissedForUrl = details.job_url;
      removeBanner();
    });
    top.append(brand, closeBtn);

    const titleEl = document.createElement("p");
    titleEl.className = "title";
    titleEl.textContent = details.job_title || "Job Application Detected";

    const subEl = document.createElement("p");
    subEl.className = "sub";
    subEl.textContent = details.company
      ? `${details.company} • Confirm to save as Applied`
      : "Open the ApplyFlow extension icon to review & confirm details.";

    const actions = document.createElement("div");
    actions.className = "actions";

    const reminderRow = document.createElement("label");
    reminderRow.className = "reminder-row";
    const reminderToggle = document.createElement("input");
    reminderToggle.type = "checkbox";
    reminderToggle.checked = true;
    const reminderText = document.createElement("span");
    reminderText.textContent = "Follow-up reminder";
    const reminderDateInput = document.createElement("input");
    reminderDateInput.type = "date";
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() + 7);
    reminderDateInput.value = `${defaultDate.getFullYear()}-${String(
      defaultDate.getMonth() + 1
    ).padStart(2, "0")}-${String(defaultDate.getDate()).padStart(2, "0")}`;
    reminderToggle.addEventListener("change", () => {
      reminderDateInput.disabled = !reminderToggle.checked;
    });
    reminderRow.append(reminderToggle, reminderText, reminderDateInput);

    const msgEl = document.createElement("p");
    msgEl.className = "msg";

    if (details.company && details.job_title) {
      const saveBtn = document.createElement("button");
      saveBtn.className = "btn-save";
      saveBtn.type = "button";
      saveBtn.textContent = "Confirm & Save to ApplyFlow";
      saveBtn.addEventListener("click", () => {
        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";
        chrome.runtime.sendMessage(
          {
            type: "SAVE_APPLICATION",
            payload: {
              ...details,
              status: "Applied",
              applied_date: new Date().toISOString().slice(0, 10),
              next_follow_up_date: reminderToggle.checked
                ? reminderDateInput.value || null
                : null,
              follow_up_title: reminderToggle.checked
                ? `Follow up on ${details.job_title} submission`
                : null,
              confirmed_by_user: true,
            },
          },
          (response) => {
            if (response && response.ok) {
              lastSavedUrl = details.job_url;
              msgEl.className = "msg ok";
              msgEl.textContent = reminderToggle.checked
                ? "Saved with follow-up reminder!"
                : "Saved to your ApplyFlow workspace!";
              setTimeout(removeBanner, 2000);
            } else {
              saveBtn.disabled = false;
              saveBtn.textContent = "Confirm & Save to ApplyFlow";
              msgEl.className = "msg err";
              msgEl.textContent =
                (response && response.error) ||
                "Open the extension icon to connect your ApplyFlow token.";
            }
          }
        );
      });
      actions.appendChild(saveBtn);
    }

    card.append(top, titleEl, subEl, reminderRow, actions, msgEl);
    shadow.append(style, card);
    document.body.appendChild(host);
  }

  let checkTimer = null;
  function scheduleSubmissionCheck() {
    if (checkTimer) clearTimeout(checkTimer);
    checkTimer = setTimeout(() => {
      if (!isSupportedJobPage()) return;
      const details = extractJobDetails();
      if (details.submissionDetected) {
        chrome.runtime.sendMessage({ type: "SUBMISSION_DETECTED" });
        showConfirmationBanner(details);
      }
    }, 900);
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message && message.type === "EXTRACT_JOB_DETAILS") {
      sendResponse(extractJobDetails());
      return false;
    }
    return false;
  });

  // Observe SPA route transitions and submission confirmation states (e.g., Unstop, LinkedIn)
  const observer = new MutationObserver(() => {
    scheduleSubmissionCheck();
  });
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
    scheduleSubmissionCheck();
  }
})();
