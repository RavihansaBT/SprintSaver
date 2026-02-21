# SprintSaver

**SprintSaver** is a lightweight, privacy-focused Chrome Extension designed to streamline the process of logging work to Jira. With a modern, intuitive interface, it allows users to track their time, visualize their day, and sync logs to Jira effortlessly.

## 🚀 Features

*   **Seamless Jira Integration**: Logs work directly to your Jira instance using your active browser session.
*   **Visual Timeline**: A proportional mini-timeline gives you an instant overview of your day, highlighting work blocks and gaps.
*   **Smart Work Logging**: Quickly add logs with start times and durations.
*   **Issue Summaries**: Automatically fetches and displays ticket summaries (e.g., "PROJ-123 - Fix Login Bug") for better context.
*   **Dark & Light Themes**: Fully themable UI that adapts to your preference.
*   **Privacy First**: All data is stored locally in your browser. No third-party servers.

## 📦 Installation

### From Source (Developer Mode)
1. Clone or download this repository to your computer.
2. Open Chrome and go to `chrome://extensions/`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked**.
5. Choose the folder with the extension files.
6. SprintSaver will now appear in your Chrome toolbar.

### From Chrome Web Store
You can also install SprintSaver directly from the [Chrome Web Store](https://chromewebstore.google.com/detail/cbcnpiehhlfdpggfnmoillohpgjnknpj?utm_source=item-share-cb).

## 🔐 Authentication

**No manual authentication is required.**

SprintSaver leverages your existing browser session to communicate with Jira.
1.  Log in to your company's Jira instance (e.g., `https://your-company.atlassian.net`) in a Chrome tab.
2.  Open SprintSaver.
3.  The extension automatically detects your session cookies to authorize API requests.
4.  **Security Note**: We do not store your passwords or API tokens.

## 📖 Step-by-Step Usage Guide

> **Special Note:**  
> For best results, **sync your worklogs to Jira daily**. This ensures your time tracking stays accurate and up-to-date with your team's workflow.  
> **Tip:** If a Jira ticket you are working on gets closed or resolved, remember to **remove it from your saved tickets** in the Settings section to keep your workspace organized.

### 1. Initial Setup
1.  Click the **Settings** tab (gear icon or "Settings" button).
2.  Enter your **Jira Base URL** (e.g., `https://myorg.atlassian.net`).
3.  Add the Jira Issue Keys you work on frequently (e.g., `PROJ-123`).
    *   *Tip: The extension will automatically fetch and save the summary for each ticket.*

### 2. Logging Work
1.  Go to the **Timeline** tab.
2.  Expand the **Log Work** section.
3.  Select an **Issue Key** from the dropdown.
4.  Enter a **Description** (optional), **Date**, **Start Time**, and **Duration**.
5.  Click **Add to Timeline**.

### 3. Managing Your Timeline
*   **Visual Overview**: The "Mini Timeline" bar shows your day at a glance.
    *   **Blue Blocks**: Logged work (width is proportional to duration).
    *   **Red Blocks**: Conflicting/Overlapping logs.
    *   **Yellow/Gap Blocks**: Unaccounted time between tasks.
*   **List View**: Expand the **Timeline** section to see a detailed list of all logs.
    *   Hover over a log to see the full issue summary.
    *   Click the **X** button to delete a log locally.

### 4. Syncing to Jira
1.  Once you are happy with your daily logs, click the green **Sync to Jira** button.
2.  The extension will upload all pending logs to Jira.
3.  A success message will confirm the sync.

## ✨ UX Enhancements

We've focused heavily on User Experience to make time tracking less tedious:
*   **Accordion Layout**: Keeps the interface clean by collapsing sections you aren't using.
*   **Proportional Mini-Timeline**: Unlike standard lists, our visual bar shows you exactly how much of your day is accounted for and where you have gaps.
*   **Conflict Detection**: Visually warns you if you've accidentally double-booked time.
*   **Theme Support**: Includes a "Dark Mode" (default) and "Light Mode" switch for comfortable viewing in any environment.

## 🛡️ Security & Privacy

*   **Local Storage**: Your settings, ticket lists, and draft logs are stored in `chrome.storage.local` on your device.
*   **Direct API Calls**: The extension communicates directly from your browser to your Jira instance. No data passes through any intermediate servers or third-party analytics.
*   **Session-Based Auth**: By using existing cookies, we avoid the risk of handling or storing sensitive API tokens or passwords.
