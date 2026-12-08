# ApplyFlow Chrome / Edge Extension

Captures job applications from **Unstop**, **Internshala**, **LinkedIn**, **Indeed**, **Wellfound**, **Greenhouse**, **Lever**, and **Workday** directly into your ApplyFlow account—with optional submission/follow-up reminders and zero API-key copy-pasting.

## Step-by-Step Setup Manual (Free, \$0)

1. **Download & Unzip**
   - In ApplyFlow (**Settings** → **Download Extension (.zip)**), download `applyflow-extension.zip` and extract it (right-click → **Extract All**).
   - *(If running straight from this repo, you can select `d:\python files\ApplyFlow\extension` directly without zipping.)*

2. **Open Browser Extensions & Enable Developer Mode**
   - Open `chrome://extensions` in Chrome (or `edge://extensions` in Edge).
   - Turn ON **Developer mode** (top-right toggle).

3. **Load Unpacked**
   - Click **Load unpacked**.
   - Select the extracted `applyflow-extension` folder (the folder containing `manifest.json`).
   - Click the **Extensions (puzzle)** icon in your toolbar and pin **ApplyFlow — Job Application Clipper**.

4. **1-Click Connect**
   - Sign in to ApplyFlow, click the **ApplyFlow** toolbar icon → **Connect ApplyFlow Account (1-Click)** *(or visit `/connect-extension` in ApplyFlow)*, and click **Authorize & Connect Extension**.

## Using the Extension on Unstop & Job Boards

- Open any job or internship on **Unstop** (`unstop.com`) or another supported site.
- When you submit an application, a small confirmation card appears in the bottom-right (or click the **ApplyFlow** toolbar icon anytime):
  - Review the extracted **Company**, **Job title**, **Platform**, **Location**, and **Status**.
  - Choose an optional **Follow-up / submission reminder** date.
  - Click **Confirm & Save to ApplyFlow**.
- ApplyFlow saves the application, logs it in **Recent Activity**, and adds your reminder to **Follow-Ups**.

## Privacy

- Only reads job listing details and visible submission confirmation text on supported job sites.
- Never reads `<input type="password">`, cookies, or unrelated browser tabs.
- Never saves an application without your explicit confirmation.
