# Fix Pack tool setup: speed test + lead form

The Fix Pack page (`fix-pack/index.html`) has two settings at the top of its script:

```js
var PSI_KEY = "";        // 1. Google PageSpeed Insights API key
var LEAD_ENDPOINT = "";  // 2. Google Apps Script web app URL
```

Until you fill them in:
- **Speed test:** the tool still tries without a key, but Google's shared free quota is usually used up, so most visitors see "limit reached".
- **Lead form:** it opens the visitor's email app with the report filled in, addressed to vicky@adscraftdigital.com.

Neither value is a secret. Both are safe to put in the page once they are locked down as shown below.

---

## 1. PageSpeed Insights API key (about 5 minutes, free)

1. Go to **console.cloud.google.com**, then create a project (for example "SEOFixNow").
2. Open **APIs & Services → Library**, search **PageSpeed Insights API**, and click **Enable**.
3. Open **APIs & Services → Credentials → Create credentials → API key**, and copy the key.
4. Click the key to edit it:
   - **Application restrictions → Websites** → add `https://adscraftdigital.com/*`
   - **API restrictions → Restrict key** → select only **PageSpeed Insights API**
   - Save.
5. Send the key to Claude, or paste it into `PSI_KEY` yourself.

Free quota is about 25,000 tests a day (Google's published default, not checked against your project). No billing account is needed.

---

## 2. Lead form → Google Sheet + email copy + LINE alert (about 15 minutes, free)

### a. Sheet and script
1. Create a Google Sheet, for example "SEOFixNow leads". The script makes a `Leads` tab with headers on the first lead.
2. In the Sheet, open **Extensions → Apps Script**.
3. Delete the sample code, paste all of `Code.gs` from this folder, and save.

### b. Deploy
1. Click **Deploy → New deployment → type: Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
2. Click **Deploy**, then allow the permissions (Sheets, send email, external requests).
3. Copy the **Web app URL** (it ends in `/exec`). Open it once in a browser: you should see `{"ok":true,...}`.
4. Send the URL to Claude, or paste it into `LEAD_ENDPOINT`.

> After any later change to `Code.gs`: **Deploy → Manage deployments → Edit → Version: New version → Deploy**. The URL stays the same.

### c. LINE alert (optional)
LINE Notify was shut down in 2025, so this uses the **LINE Messaging API** of your LINE OA.

1. Go to **developers.line.biz**, open your provider, then the Messaging API channel of @adscraftdigital.
2. On **Messaging API** tab: issue a **Channel access token (long-lived)** and copy it.
3. On **Basic settings** tab: copy **Your user ID** (starts with `U`).
4. In Apps Script: **Project Settings → Script properties → Add**
   - `LINE_CHANNEL_TOKEN` = the token
   - `LINE_TO` = your user ID
5. Make sure your personal LINE has added @adscraftdigital as a friend, or push messages cannot reach you.

Push messages count toward your LINE OA monthly message quota. One alert is sent per lead.

### What gets sent where
| Where | What |
|---|---|
| Google Sheet `Leads` | time, name, email, LINE/phone, URL, keyword, counts, full summary, page, referrer, UTM |
| Visitor's inbox | a copy of their Fix Pack. It is sent from the Google account that deployed the script, with reply-to set to vicky@adscraftdigital.com |
| Your LINE | short alert: name, email, URL, counts |

Limits: Apps Script can send about 100 emails a day from a free Gmail account (Google's published quota, not checked). The lead is always saved to the Sheet first, so an email or LINE failure does not lose it.

### Privacy (PDPA)
- The form asks for consent before sending and says what the data is for.
- Keep the Sheet private. Delete a lead's row if they ask you to.
- Never put the LINE token in the website or in `Code.gs`. Keep it only in Script properties.
