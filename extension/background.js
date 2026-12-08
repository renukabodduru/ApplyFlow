const DEFAULT_BASE_URL = "http://localhost:3000";

async function getConfig() {
  const stored = await chrome.storage.local.get(["applyflowUrl", "applyflowToken"]);
  const baseUrl = (stored.applyflowUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const token = (stored.applyflowToken || "").trim();
  return { baseUrl, token };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== "string") return false;

  if (message.type === "STORE_CONNECTION") {
    (async () => {
      try {
        const applyflowUrl = (message.baseUrl || DEFAULT_BASE_URL)
          .trim()
          .replace(/\/+$/, "");
        const applyflowToken = String(message.token || "").trim();
        if (!applyflowToken.startsWith("af_ext_")) {
          sendResponse({ ok: false, error: "Invalid token format." });
          return;
        }
        await chrome.storage.local.set({ applyflowUrl, applyflowToken });
        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error ? err.message : "Failed to store connection.",
        });
      }
    })();
    return true;
  }

  if (message.type === "SUBMISSION_DETECTED") {
    if (sender.tab && typeof sender.tab.id === "number") {
      chrome.action.setBadgeText({ tabId: sender.tab.id, text: "✓" });
      chrome.action.setBadgeBackgroundColor({
        tabId: sender.tab.id,
        color: "#F97316",
      });
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message.type === "VERIFY_TOKEN") {
    (async () => {
      try {
        const baseUrl = (message.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
        const token = (message.token || "").trim();
        if (!token) {
          sendResponse({ ok: false, error: "Enter an API token first." });
          return;
        }
        const res = await fetch(`${baseUrl}/api/v1/extension/applications`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          sendResponse({
            ok: false,
            error: json.error || `Server responded ${res.status}`,
          });
          return;
        }
        sendResponse({ ok: true, tokenName: json.tokenName || "Connected" });
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Could not reach ApplyFlow server.",
        });
      }
    })();
    return true;
  }

  if (message.type === "SAVE_APPLICATION") {
    (async () => {
      try {
        const { baseUrl, token } = await getConfig();
        if (!token) {
          sendResponse({
            ok: false,
            error:
              "No ApplyFlow API token configured. Open Settings inside this extension to paste your token.",
          });
          return;
        }

        const payload = {
          company: String(message.payload?.company || "").trim(),
          job_title: String(message.payload?.job_title || "").trim(),
          job_url: message.payload?.job_url || null,
          job_description: message.payload?.job_description || null,
          platform: String(message.payload?.platform || "Browser Extension"),
          location: message.payload?.location || null,
          status: message.payload?.status === "Applied" ? "Applied" : "Saved",
          applied_date: message.payload?.applied_date || null,
          next_follow_up_date: message.payload?.next_follow_up_date || null,
          follow_up_title: message.payload?.follow_up_title || null,
          notes: message.payload?.notes || null,
          confirmed_by_user: Boolean(message.payload?.confirmed_by_user),
        };

        const res = await fetch(`${baseUrl}/api/v1/extension/applications`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });

        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          sendResponse({
            ok: false,
            error: json.error || `Failed to save (${res.status})`,
          });
          return;
        }

        if (sender.tab && typeof sender.tab.id === "number") {
          chrome.action.setBadgeText({ tabId: sender.tab.id, text: "" });
        }

        sendResponse({ ok: true, application: json.application });
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Network error while contacting ApplyFlow.",
        });
      }
    })();
    return true;
  }

  return false;
});
