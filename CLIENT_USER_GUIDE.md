# SupportIQ Client User Guide

SupportIQ brings company knowledge, customer conversations, and human support into one workspace.

**Open SupportIQ:** [https://supportiq-frontend-uu7f.onrender.com](https://supportiq-frontend-uu7f.onrender.com)

## Create your workspace

1. Choose **Create workspace** and enter your company name, business email, administrator name, and password.
2. Your new workspace opens with a short setup checklist. You can start using the workspace right away or finish setup later.
3. Use the checklist to add approved knowledge, invite your support team, and set up customer chat.

## The company workspace

The main navigation has five areas:

- **Overview** shows real conversation and ticket counts, recent activity, and shortcuts.
- **Inbox** is where your team reviews conversations, assigns an agent, replies to customers, adds private notes, and resolves tickets.
- **Knowledge** is where administrators add and manage the company’s approved support documents.
- **Team** shows workspace members and available role controls.
- **Settings** holds the company profile, chat appearance, website widget instructions, support preferences, and advanced AI settings.

Choose **More** for the customer chat preview, orders and refunds, analytics, subscription and usage, and account settings.

### Overview

Use **Open inbox** to review customer requests, **Upload knowledge document** to add an approved source, or **Preview customer chat** to try the customer experience. Counts appear when the workspace service is connected; unavailable values are shown as a dash.

### Inbox

Select a conversation to read the thread and customer context. Assign it to a team member, send a customer-visible reply, or add a private internal note. Resolve a ticket after entering a short resolution reason. Private notes stay with your company team.

### Knowledge

Upload PDF, DOCX, TXT, or Markdown files up to 10 MB. You can drag a file onto the upload area or choose **Browse files**. Wait until the status reads **Ready** before testing questions that depend on it. Use **Preview** to check extracted text. A failed document shows a plain-language status and can be retried.

Only upload material your company has approved for customer support. The assistant uses company-scoped sources and shows citations when it can ground an answer in a document. It should ask for clarification or offer a human handoff when it cannot answer confidently.

### Team

Administrators can view members, change eligible roles, suspend or reactivate members, and start an agent invitation. Invitation delivery depends on the workspace email configuration. If the workspace does not provide a shareable invitation link, ask your SupportIQ administrator to configure delivery before onboarding agents. Share any invitation link privately with its intended recipient.

### Customer chat and website widget

Open **More → Customer chat preview** to try the customer-facing chat. Customers can also use your company’s public chat page without a SupportIQ account.

To install the widget:

1. Open **Settings → Website chat widget**.
2. Set the assistant name, optional logo, welcome message, and primary color. Review the preview.
3. Save your settings, then copy the company-specific installation snippet.
4. Add the snippet to your website’s shared footer or body-end code area. The Settings page includes steps for React, plain HTML, WordPress, Shopify, Wix, and Squarespace.
5. Open the customer chat on your website and send a test message.

The installation snippet contains a public company identifier. Do not add account passwords, API keys, or other secrets to the snippet.

### Orders, refunds, plans, and analytics

Use **More → Orders & refunds** to review order details and the existing demo refund workflow. The configured payment provider is demo-only; requesting or approving a refund does not move money. **Subscription & usage** and **Analytics** show the workspace’s current product information and recorded activity.

### Account and sign-out

Open **More → Account** to change your password. Choose **Sign out** when you are finished, especially on a shared computer.

## Helpful operating notes

- The hosted demonstration uses free services. The backend may sleep when idle, so the first visit after a quiet period can take longer while it wakes.
- The AI uses the server’s configured provider when available and a safe local fallback otherwise. The current deployment does not have a Gemini key configured.
- Email delivery is not configured for the hosted demonstration.
- Subscription payments and refunds are demonstrations only.
- The hosted service does not have verified persistent file storage. Keep your original company documents in your normal approved storage.
- Do not upload confidential documents to an external AI provider unless your company has approved that use.