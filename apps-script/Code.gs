/**
 * SEOFixNow Fix Pack leads -> Google Sheet + email copy + LINE alert.
 *
 * Paste this into the Apps Script editor of your Google Sheet
 * (Extensions > Apps Script), then deploy it as a web app. See README.md.
 *
 * Secrets are NOT in this file. Add them in Project Settings > Script properties:
 *   LINE_CHANNEL_TOKEN  LINE Messaging API channel access token (long-lived)
 *   LINE_TO             your LINE user ID (starts with "U"), from the LINE Developers console
 * Both are optional: without them the lead is still saved and emailed.
 */

var SHEET_NAME = 'Leads';
var REPLY_TO = 'vicky@adscraftdigital.com';
var HEADERS = ['Time', 'Name', 'Email', 'LINE / phone', 'Page URL', 'Keyword', 'Business',
  'Critical', 'Improve', 'Passed', 'Fix Pack summary', 'Sent from', 'Referrer',
  'utm_source', 'utm_medium', 'utm_campaign'];

function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return json_({ ok: true });                 // honeypot: bots fill the hidden field
    var email = str_(d.email, 200);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json_({ ok: false, error: 'email' });
    if (d.consent !== true) return json_({ ok: false, error: 'consent' });

    var lead = {
      name: str_(d.name, 100), email: email, contact: str_(d.contact, 100),
      url: str_(d.url, 500), keyword: str_(d.keyword, 150), business: str_(d.business, 150),
      counts: d.counts || {}, summary: text_(d.summary, 4000),
      page: str_(d.page, 500), referrer: str_(d.referrer, 300), utm: d.utm || {}
    };

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet_().appendRow([new Date(), lead.name, lead.email, lead.contact, lead.url, lead.keyword, lead.business,
        num_(lead.counts.fail), num_(lead.counts.warn), num_(lead.counts.pass), lead.summary,
        lead.page, lead.referrer, str_(lead.utm.utm_source, 100), str_(lead.utm.utm_medium, 100),
        str_(lead.utm.utm_campaign, 100)].map(cell_));
    } finally {
      lock.releaseLock();
    }

    // The lead is saved. Email and LINE are best-effort: a failure there must not lose the lead.
    try { emailLead_(lead); } catch (err) { console.error('email', err); }
    try { notifyLine_(lead); } catch (err) { console.error('line', err); }
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

// Open the web app URL in a browser to check that the deployment works.
function doGet() {
  return json_({ ok: true, service: 'SEOFixNow Fix Pack leads' });
}

function emailLead_(lead) {
  var body = 'Hi ' + (lead.name || 'there') + ',\n\n' +
    'Here is your SEO Fix Pack from SEOFixNow.\n' +
    'นี่คือรายงาน SEO Fix Pack ของคุณจาก SEOFixNow\n\n' +
    lead.summary + '\n\n' +
    'Want help fixing it? Reply to this email or message us on LINE: https://line.me/R/ti/p/@adscraftdigital\n' +
    'อยากให้เราช่วยแก้ ตอบกลับอีเมลนี้ หรือทัก LINE @adscraftdigital ได้เลย\n\n' +
    'SEOFixNow by Adscraft Digital\nhttps://adscraftdigital.com/seofixnow/';
  MailApp.sendEmail({ to: lead.email, replyTo: REPLY_TO, name: 'SEOFixNow by Adscraft Digital',
    subject: 'Your SEO Fix Pack' + (lead.url ? ' for ' + lead.url : ''), body: body });
}

function notifyLine_(lead) {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('LINE_CHANNEL_TOKEN'), to = props.getProperty('LINE_TO');
  if (!token || !to) return;
  var c = lead.counts;
  var text = '🔔 New Fix Pack lead\n' +
    (lead.name || '-') + ' · ' + lead.email + (lead.contact ? '\n' + lead.contact : '') +
    (lead.url ? '\n' + lead.url : '') +
    '\nCritical ' + num_(c.fail) + ' · Improve ' + num_(c.warn) + ' · Passed ' + num_(c.pass);
  var res = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token },
    payload: JSON.stringify({ to: to, messages: [{ type: 'text', text: text.slice(0, 4900) }] })
  });
  if (res.getResponseCode() !== 200) console.error('LINE push failed', res.getResponseCode(), res.getContentText());
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); }
  return sh;
}

function str_(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
// Like str_ but keeps line breaks (for the multi-line Fix Pack summary)
function text_(v, max) { return String(v == null ? '' : v).replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, max); }
function num_(v) { var n = Number(v); return isFinite(n) ? n : 0; }
// Stop text that starts with = + - @ from running as a spreadsheet formula
function cell_(v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
