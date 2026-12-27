// The "good deals" email (migration 0075): sent ONLY to the users who ticked "Email me good
// deals on used plugins" (deal_email_optins), twice a month at most, and only after Victor has
// read the preview. Every email carries its own unsubscribe link and the one-click
// List-Unsubscribe headers.
//
// Usage (from the repo root):
//   node --env-file=.env.local supabase/scripts/send-deals-email.mjs                       preview only
//   node --env-file=.env.local supabase/scripts/send-deals-email.mjs --listings 1176,1276  choose the listings
//   node --env-file=.env.local supabase/scripts/send-deals-email.mjs --test me@example.com one test email
//   node --env-file=.env.local supabase/scripts/send-deals-email.mjs --send                everyone who opted in
// Options: --subject "..." --intro "..." --count 8
// A real send is written to deals-email-log.json (commit it afterwards), and --send refuses to
// run less than 14 days after the last one, to keep the "twice a month at most" promise.
// --force sends anyway.
//
// Without --listings it picks the active listings with the biggest saving compared to the new
// price (plugins.new_price_eur, migration 0077), one per seller first, then the newest ones.
// The preview is written to deals-email-preview.html (not committed): open it in a browser.
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { readLog, record, refusal } from "./deals-email-log.mjs";

const ORIGIN = "https://www.pluginresale.com";
const args = process.argv.slice(2);
const option = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? null : args[i + 1];
};
const count = Number(option("count") ?? 8);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY);

const escapeHtml = (text) =>
  String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const euros = (amount) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: Number.isInteger(Number(amount)) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
const productName = (l) =>
  l.plugin_name.toLowerCase().startsWith(l.developer_name.toLowerCase())
    ? l.plugin_name
    : `${l.developer_name} ${l.plugin_name}`;
// Same rule as src/lib/new-price.ts: the saving is measured against the lowest new price seen
// at the developer (its sale price the day it was checked, else its list price).
const newEur = (l) =>
  l.plugin_new_price_eur
    ? l.plugin_new_sale_price
      ? (l.plugin_new_price_eur * l.plugin_new_sale_price) / l.plugin_new_price
      : Number(l.plugin_new_price_eur)
    : null;
const saving = (l) => (newEur(l) ? Math.round((1 - l.price_eur / newEur(l)) * 100) : null);

// Only licenses that can really change hands: active, developer allows the transfer.
const { data: active, error } = await anon
  .from("listing_cards")
  .select("*")
  .eq("status", "active")
  .eq("transferable", true)
  .order("created_at", { ascending: false })
  .limit(1000);
if (error) throw error;

let picked;
const ids = option("listings");
if (ids) {
  const wanted = ids.split(",").map(Number);
  picked = wanted.map((id) => active.find((l) => l.id === id)).filter(Boolean);
  const missing = wanted.filter((id) => !picked.some((l) => l.id === id));
  if (missing.length) console.warn(`not active or not transferable, left out: ${missing.join(", ")}`);
} else {
  const deals = active
    .filter((l) => (saving(l) ?? 0) >= 30)
    .sort((a, b) => saving(b) - saving(a));
  // One listing per seller first, so one seller's 20 listings do not fill the email.
  const seen = new Set();
  picked = deals.filter((l) => !seen.has(l.seller_id) && seen.add(l.seller_id));
  picked.push(...deals.filter((l) => !picked.includes(l)));
  picked.push(...active.filter((l) => !picked.includes(l)));
  picked = picked.slice(0, count);
}
if (picked.length === 0) throw new Error("no listing to show");

const imageUrl = (path) => `${url}/storage/v1/object/public/plugin-images/${path}`;

const card = (l) => {
  const percent = saving(l);
  const link = `${ORIGIN}/listings/${l.id}?utm_source=deals-email`;
  return `
  <tr><td style="padding:0 0 16px">
    <a href="${link}" style="display:block;text-decoration:none;color:#17171B;background:#FFFFFF;border:1px solid #D9D4C9;border-radius:12px;overflow:hidden">
      ${
        l.plugin_image_path
          ? `<img src="${imageUrl(l.plugin_image_path)}" alt="" width="536" style="display:block;width:100%;height:auto;max-height:260px;object-fit:cover;background:#17171B">`
          : ""
      }
      <span style="display:block;padding:14px 16px">
        <span style="display:block;font-size:13px;color:#55545C">${escapeHtml(l.developer_name)}</span>
        <span style="display:block;font-size:18px;font-weight:600">${escapeHtml(l.plugin_name)}</span>
        <span style="display:block;margin-top:6px;font-size:20px;font-weight:700;font-family:Menlo,Consolas,monospace">${euros(l.price_eur)}${
          percent !== null && percent >= 10
            ? ` <span style="font-size:13px;font-weight:600;color:#1F6B44;background:#E1F0E6;border-radius:99px;padding:2px 8px;font-family:Arial,sans-serif">-${percent}% vs new</span>`
            : ""
        }</span>
        ${
          percent !== null && percent >= 10
            ? `<span style="display:block;margin-top:4px;font-size:13px;color:#55545C">New: about ${euros(Math.round(newEur(l)))} at ${escapeHtml(l.developer_name)}${l.plugin_new_sale_price ? " (its sale price)" : " (list price)"}</span>`
            : ""
        }
      </span>
    </a>
  </td></tr>`;
};

const subject = option("subject") ?? `${picked.length} second-hand plugin deals: ${productName(picked[0])} for ${euros(picked[0].price_eur)}`;
const intro =
  option("intro") ??
  "Here are the best prices on second-hand plugin licenses right now on Plugin Resale. Each one is sold by its owner: you pay them directly with PayPal Goods & Services, and the license is transferred to your account by the developer.";

const html = (token) => `<!doctype html>
<html><body style="margin:0;padding:24px 12px;background:#F2EFE8;font-family:Arial,Helvetica,sans-serif;color:#17171B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:568px;margin:0 auto">
  <tr><td style="padding:0 0 8px;font-size:22px;font-weight:700">Plugin Resale</td></tr>
  <tr><td style="padding:0 0 20px;font-size:15px;line-height:1.5">${escapeHtml(intro)}</td></tr>
  ${picked.map(card).join("")}
  <tr><td style="padding:4px 0 24px">
    <a href="${ORIGIN}/browse?utm_source=deals-email" style="display:inline-block;padding:12px 20px;background:#C2410C;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600">See all second-hand licenses</a>
  </td></tr>
  <tr><td style="font-size:12px;line-height:1.5;color:#55545C;border-top:1px solid #D9D4C9;padding-top:14px">
    Prices and availability as of today: a license can be reserved or sold at any time. New prices are the lowest we saw at each developer: its sale price when it had one, else its list price.<br><br>
    You get this email because you asked for our good deals email on Plugin Resale. We send it twice a month at most.
    <a href="${ORIGIN}/unsubscribe?t=${token}" style="color:#55545C">Unsubscribe</a><br><br>
    Plugin Resale, SAS Boring Vic, contact@pluginresale.com
  </td></tr>
</table>
</body></html>`;

writeFileSync("deals-email-preview.html", html("preview"));
console.log(`Subject: ${subject}`);
for (const l of picked) {
  console.log(`  #${l.id}  ${productName(l)}  ${euros(l.price_eur)}  ${saving(l) !== null ? `-${saving(l)}% vs new` : "(no new price)"}`);
}
console.log("Preview written to deals-email-preview.html");

async function send(to, token) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Plugin Resale <contact@pluginresale.com>",
      to,
      subject,
      html: html(token),
      headers: {
        "List-Unsubscribe": `<${ORIGIN}/api/unsubscribe?t=${token}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }),
  });
  if (!res.ok) console.error(`  failed for one recipient: ${await res.text()}`);
  return res.ok;
}

const test = option("test");
if (test) {
  // The test link is not a real token: its Unsubscribe button answers with an error, on purpose.
  console.log((await send(test, "00000000-0000-0000-0000-000000000000")) ? `Test sent to ${test}` : "Test failed");
} else if (args.includes("--send")) {
  // Twice a month at most: a second send too soon is refused (deals-email-log.mjs).
  const tooSoon = refusal(readLog());
  if (tooSoon && !args.includes("--force")) {
    console.error(`Nothing sent: ${tooSoon}`);
    console.error("People who opted in were promised two emails a month at most. --force sends anyway.");
    process.exit(1);
  }
  const { data: optins, error: optinsError } = await admin.from("deal_email_optins").select("user_id, token");
  if (optinsError) throw optinsError;
  // Logged before the first email leaves, so a run that stops half-way still blocks a second one.
  const entry = { sent_at: new Date().toISOString(), subject, listings: picked.map((l) => l.id), recipients: 0 };
  record(entry);
  let sent = 0;
  for (const optin of optins) {
    const { data } = await admin.auth.admin.getUserById(optin.user_id);
    const email = data.user?.email;
    if (!email || email.endsWith("@deleted.pluginresale.com")) continue;
    if (await send(email, optin.token)) sent += 1;
    await new Promise((resolve) => setTimeout(resolve, 600)); // Resend allows 2 requests a second
  }
  record({ ...entry, recipients: sent });
  console.log(`Sent to ${sent} of ${optins.length} people who opted in.`);
  console.log("Written to supabase/scripts/deals-email-log.json: commit that file.");
} else {
  console.log("Nothing sent. --test <email> sends one test, --send sends to everyone who opted in.");
}
