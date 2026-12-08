const DEFAULT_BASE_URL = "http://localhost:3000";

const settingsView = document.getElementById("settings-view");
const clipperView = document.getElementById("clipper-view");
const toggleSettingsBtn = document.getElementById("toggle-settings");
const backBtn = document.getElementById("back-to-clipper");
const saveSettingsBtn = document.getElementById("save-settings");

const serverUrlInput = document.getElementById("server-url");
const apiTokenInput = document.getElementById("api-token");
const settingsStatus = document.getElementById("settings-status");

const detectBanner = document.getElementById("detect-banner");
const connectCta = document.getElementById("connect-cta");
const oneClickConnectBtn = document.getElementById("one-click-connect");
const captureForm = document.getElementById("capture-form");
const formStatus = document.getElementById("form-status");
const submitBtn = document.getElementById("submit-btn");

const companyInput = document.getElementById("company");
const jobTitleInput = document.getElementById("job_title");
const platformInput = document.getElementById("platform");
const statusInput = document.getElementById("status");
const locationInput = document.getElementById("location");
const appliedDateInput = document.getElementById("applied_date");
const jobUrlInput = document.getElementById("job_url");
const reminderCheck = document.getElementById("reminder-check");
const reminderFields = document.getElementById("reminder-fields");
const reminderDateInput = document.getElementById("reminder_date");
const reminderTitleInput = document.getElementById("reminder_title");
const notesInput = document.getElementById("notes");
const confirmCheck = document.getElementById("confirm-check");

let extractedDescription = "";

function dateOffsetISO(daysAhead = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function syncReminderDefaults(forceTitle = false) {
  const isSaved = statusInput.value === "Saved";
  if (!reminderDateInput.value) {
    reminderDateInput.value = dateOffsetISO(isSaved ? 3 : 7);
  }
  if (forceTitle || !reminderTitleInput.value.trim()) {
    reminderTitleInput.value = isSaved
      ? "Submit application before deadline"
      : "Follow up on submission";
  }
}

reminderCheck.addEventListener("change", () => {
  if (reminderCheck.checked) {
    reminderFields.classList.remove("hidden");
    syncReminderDefaults(false);
  } else {
    reminderFields.classList.add("hidden");
  }
});

statusInput.addEventListener("change", () => {
  const isSaved = statusInput.value === "Saved";
  const current = reminderTitleInput.value.trim();
  if (
    !current ||
    current === "Submit application before deadline" ||
    current === "Follow up on submission"
  ) {
    reminderTitleInput.value = isSaved
      ? "Submit application before deadline"
      : "Follow up on submission";
  }
  if (
    reminderDateInput.value === dateOffsetISO(3) ||
    reminderDateInput.value === dateOffsetISO(7)
  ) {
    reminderDateInput.value = dateOffsetISO(isSaved ? 3 : 7);
  }
});

function showView(view) {
  if (view === "settings") {
    settingsView.classList.remove("hidden");
    clipperView.classList.add("hidden");
    toggleSettingsBtn.textContent = "Clipper";
  } else {
    settingsView.classList.add("hidden");
    clipperView.classList.remove("hidden");
    toggleSettingsBtn.textContent = "Settings";
  }
}

toggleSettingsBtn.addEventListener("click", () => {
  const isSettingsHidden = settingsView.classList.contains("hidden");
  showView(isSettingsHidden ? "settings" : "clipper");
});

backBtn.addEventListener("click", () => showView("clipper"));

oneClickConnectBtn.addEventListener("click", async () => {
  const stored = await chrome.storage.local.get(["applyflowUrl"]);
  const baseUrl = (stored.applyflowUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  chrome.tabs.create({ url: `${baseUrl}/connect-extension` });
});

saveSettingsBtn.addEventListener("click", async () => {
  const applyflowUrl = (serverUrlInput.value || DEFAULT_BASE_URL)
    .trim()
    .replace(/\/+$/, "");
  const applyflowToken = apiTokenInput.value.trim();

  settingsStatus.className = "status";
  settingsStatus.textContent = "Verifying token...";
  saveSettingsBtn.disabled = true;

  chrome.runtime.sendMessage(
    {
      type: "VERIFY_TOKEN",
      baseUrl: applyflowUrl,
      token: applyflowToken,
    },
    async (response) => {
      saveSettingsBtn.disabled = false;
      if (response && response.ok) {
        await chrome.storage.local.set({ applyflowUrl, applyflowToken });
        settingsStatus.className = "status ok";
        settingsStatus.textContent = `Connected (${response.tokenName})`;
      } else {
        settingsStatus.className = "status err";
        settingsStatus.textContent =
          (response && response.error) || "Verification failed.";
      }
    }
  );
});

captureForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!confirmCheck.checked) {
    formStatus.className = "status err";
    formStatus.textContent = "Please confirm the extracted details first.";
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Saving...";
  formStatus.className = "status";
  formStatus.textContent = "";

  chrome.runtime.sendMessage(
    {
      type: "SAVE_APPLICATION",
      payload: {
        company: companyInput.value,
        job_title: jobTitleInput.value,
        platform: platformInput.value,
        status: statusInput.value,
        location: locationInput.value,
        applied_date: appliedDateInput.value || null,
        next_follow_up_date: reminderCheck.checked
          ? reminderDateInput.value || null
          : null,
        follow_up_title: reminderCheck.checked
          ? reminderTitleInput.value.trim() || null
          : null,
        job_url: jobUrlInput.value || null,
        job_description: extractedDescription || null,
        notes: notesInput.value || null,
        confirmed_by_user: true,
      },
    },
    (response) => {
      submitBtn.disabled = false;
      submitBtn.textContent = "Confirm & Save to ApplyFlow";
      if (response && response.ok) {
        formStatus.className = "status ok";
        formStatus.textContent = "Saved to your ApplyFlow workspace!";
      } else {
        formStatus.className = "status err";
        formStatus.textContent =
          (response && response.error) || "Could not save application.";
      }
    }
  );
});

async function init() {
  const stored = await chrome.storage.local.get(["applyflowUrl", "applyflowToken"]);
  serverUrlInput.value = stored.applyflowUrl || DEFAULT_BASE_URL;
  apiTokenInput.value = stored.applyflowToken || "";
  appliedDateInput.value = dateOffsetISO(0);
  syncReminderDefaults(true);

  if (!stored.applyflowToken) {
    connectCta.classList.remove("hidden");
  } else {
    connectCta.classList.add("hidden");
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;

  if (tab.url && /^https?:\/\//i.test(tab.url)) {
    jobUrlInput.value = tab.url;
  }

  chrome.tabs.sendMessage(
    tab.id,
    { type: "EXTRACT_JOB_DETAILS" },
    (details) => {
      if (chrome.runtime.lastError || !details) return;

      if (details.company) companyInput.value = details.company;
      if (details.job_title) jobTitleInput.value = details.job_title;
      if (details.location) locationInput.value = details.location;
      if (details.job_url) jobUrlInput.value = details.job_url;
      if (details.job_description) {
        extractedDescription = details.job_description;
      }

      if (details.platform) {
        const hasOption = Array.from(platformInput.options).some(
          (opt) => opt.value === details.platform
        );
        if (hasOption) platformInput.value = details.platform;
      }

      if (details.status) {
        statusInput.value = details.status;
        syncReminderDefaults(true);
      }

      if (details.submissionDetected) {
        detectBanner.className = "banner";
        detectBanner.textContent = `Submission detected on ${details.platform}. Review & confirm below to save.`;
        detectBanner.classList.remove("hidden");
      } else if (details.uncertainFields && details.uncertainFields.length > 0) {
        detectBanner.className = "banner warn";
        detectBanner.textContent =
          "Some details could not be read automatically. Please fill/confirm before saving.";
        detectBanner.classList.remove("hidden");
      }
    }
  );
}

init();
