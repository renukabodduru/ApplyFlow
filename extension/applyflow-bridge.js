/**
 * ApplyFlow Web-to-Extension Connection Bridge
 * Runs ONLY on the ApplyFlow web origin (http://localhost:3000 / 127.0.0.1:3000)
 * so users can connect the extension in one click without copying API keys.
 */
(function () {
  if (window.location.pathname !== "/connect-extension") {
    return;
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window || event.origin !== window.location.origin) {
      return;
    }

    const data = event.data;
    if (!data || data.type !== "APPLYFLOW_EXTENSION_CONNECT") {
      return;
    }

    const token = typeof data.token === "string" ? data.token.trim() : "";
    const baseUrl =
      typeof data.baseUrl === "string"
        ? data.baseUrl.trim().replace(/\/+$/, "")
        : window.location.origin;

    if (!token.startsWith("af_ext_")) {
      window.postMessage(
        {
          type: "APPLYFLOW_EXTENSION_CONNECTED",
          ok: false,
          error: "Invalid extension token payload.",
        },
        window.location.origin
      );
      return;
    }

    chrome.runtime.sendMessage(
      {
        type: "STORE_CONNECTION",
        baseUrl,
        token,
      },
      (response) => {
        if (chrome.runtime.lastError || !response || !response.ok) {
          window.postMessage(
            {
              type: "APPLYFLOW_EXTENSION_CONNECTED",
              ok: false,
              error:
                (response && response.error) ||
                chrome.runtime.lastError?.message ||
                "Failed to save extension connection.",
            },
            window.location.origin
          );
          return;
        }

        window.postMessage(
          {
            type: "APPLYFLOW_EXTENSION_CONNECTED",
            ok: true,
          },
          window.location.origin
        );
      }
    );
  });
})();
