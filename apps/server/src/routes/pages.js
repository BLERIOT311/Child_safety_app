// Two public web pages Google Play asks for: the privacy policy and how to
// delete an account. Their links go in the Play Console.
const express = require('express');
const { retentionDays } = require('../services/cleanup');

const router = express.Router();

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

function page(title, body) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} – SafeTag</title>
<style>
body{margin:0;font:17px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0b0d14;background:#fff}
main{max-width:720px;margin:0 auto;padding:32px 20px 64px}
h1{font-size:32px;line-height:1.15;margin:0 0 4px}h2{font-size:21px;margin:32px 0 8px}
.meta{color:#4a5064;margin:0 0 24px}a{color:#1240e0}li{margin:4px 0}
@media (prefers-color-scheme: dark){body{background:#0a0d18;color:#e9ecf5}.meta{color:#a3abc2}a{color:#7d9bff}}
</style></head><body><main>${body}</main></body></html>`;
}

function contact() {
  const email = process.env.SUPPORT_EMAIL;
  return email
    ? `<a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`
    : 'the contact address shown on the SafeTag Google Play page';
}

router.get('/privacy', (req, res) => {
  const days = retentionDays();
  res.type('html').send(
    page(
      'Privacy policy',
      `<h1>SafeTag privacy policy</h1>
<p class="meta">Last updated: 2 December 2026</p>
<p>SafeTag lets a parent see where their child's SafeTag device is and get an alert when the child leaves or returns to a safe zone the parent created. This page explains what data SafeTag handles and why.</p>

<h2>What we collect</h2>
<ul>
<li><strong>Parent account:</strong> email address and password. The password is stored only as a one-way hash; nobody can read it.</li>
<li><strong>Device positions:</strong> the GPS position (latitude, longitude, time) sent by the SafeTag device carried by the child. This is precise location data.</li>
<li><strong>Child's first name</strong> (or nickname), as typed by the parent, to label the device and alerts.</li>
<li><strong>Safe zones:</strong> the places, sizes and names the parent sets (for example "School").</li>
<li><strong>Alerts:</strong> when the device left or returned to a safe zone.</li>
<li><strong>Push token:</strong> an ID for the parent's phone, used only to deliver alerts.</li>
</ul>
<p>The SafeTag app does not read the location of the parent's phone, contacts, photos or other data on the phone.</p>

<h2>Why we use it</h2>
<p>Only to show the parent where the device is, to check the safe zones, and to send alerts. We do not sell data, show ads, or use the data for profiling.</p>

<h2>Who can see it</h2>
<p>Only the parent account that added the device. Data is sent over encrypted connections (HTTPS). Alerts are delivered through Expo's push service and Google Firebase Cloud Messaging, which receive the alert text and the phone's push token only to deliver the notification. The server and database are hosted by a cloud hosting provider that stores the data on our behalf.</p>

<h2>How long we keep it</h2>
<p>Device positions and alerts are deleted automatically after ${days} days (the newest position of each device is kept so the map is not empty). Account data, devices and safe zones are kept until the parent deletes them or deletes the account.</p>

<h2>Deleting your data</h2>
<p>In the app: <strong>Settings → Delete account</strong>. This immediately deletes the account, devices, positions, safe zones, alerts and push tokens. See <a href="/delete-account">how to delete your account</a>.</p>

<h2>Children</h2>
<p>The SafeTag app is for parents and guardians. Children do not use the app and do not create accounts; the child carries the SafeTag device. A parent must only add a device for a child they are responsible for.</p>

<h2>Contact</h2>
<p>Questions or requests: ${contact()}.</p>`
    )
  );
});

router.get('/delete-account', (req, res) => {
  res.type('html').send(
    page(
      'Delete your account',
      `<h1>Delete your SafeTag account</h1>
<p class="meta">SafeTag</p>
<h2>In the app (fastest)</h2>
<ol>
<li>Open SafeTag and log in.</li>
<li>Tap <strong>Settings</strong>, then <strong>Delete account</strong>.</li>
<li>Type your password and confirm.</li>
</ol>
<h2>Without the app</h2>
<p>Write to ${contact()} from the email address of your account and ask for deletion. We delete it within 30 days and reply to confirm.</p>
<h2>What is deleted</h2>
<p>Everything: your account, email and password hash, your devices and their positions, safe zones, alerts, and push tokens. Nothing is kept afterwards.</p>`
    )
  );
});

module.exports = router;
