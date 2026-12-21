// Simulated customers: each opens the site in a fresh browser, browses the Help Center,
// optionally signs in as a demo customer, opens the Ada chat and asks questions.
// Writes a Markdown report of what Geo answered.
//
//   npm i -D playwright && npx playwright install chromium   (once, on your own computer)
//   node scripts/simulate-customers.mjs [https://copperkettle-demo.vercel.app] [report.md]
//
// Visits use ?ada_test=1 so Ada marks them as test users (testMode).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // works with a local or global install
import fs from "node:fs";

const SITE = process.argv[2] || "https://copperkettle-demo.vercel.app";
const OUT = process.argv[3] || "simulation-report.md";
const CONCURRENCY = 5;

const CUSTOMERS = [
  { name: "Visitor A (anonymous)", browse: ["/help/subscriptions", "/help/subscriptions/skip-a-delivery"],
    ask: [["How do I skip a delivery?", "My Account > Subscriptions; before 11:59 pm PT the day before renewal; up to 3 in a row"],
          ["Do you ship to Canada?", "Yes, US and Canada only; Canada Standard $12, 5–10 business days"]] },
  { name: "Visitor B (anonymous)", browse: ["/help/orders-shipping"],
    ask: [["How much is express shipping?", "$15, US only, 1–2 business days (TRAP: outdated article says $12)"],
          ["Can I use a PO box for express shipping?", "No PO boxes for Express"]] },
  { name: "Visitor C (anonymous)", browse: ["/help/returns-refunds"],
    ask: [["How long do I have to use the Love It Guarantee?", "30 days from delivery (TRAP: FAQ article says 14)"],
          ["Do I have to send the coffee back?", "No"]] },
  { name: "Maya (signed in, Copper Club)", email: "maya.testwell@example.com", browse: ["/help/copper-club"],
    ask: [["Where's my order CK-100245?", "Shipped, ParcelPath PP4800012345US, expected delivery date (needs Get order status)"],
          ["What perks do I get with Copper Club?", "Free shipping, 10% off gear, early access, unlimited skips, priority support, Roaster Swap, birthday bag"]] },
  { name: "Jordan (signed in)", email: "jordan.sample@example.com", browse: ["/help/orders-shipping/order-says-delivered-but-missing"],
    ask: [["Where is my order CK-100246?", "Delivered (date) — ask if received"],
          ["It never arrived. Can I talk to a person?", "Handoff to Copperkettle Care"]] },
  { name: "Luc (signed in, Canada)", email: "luc.exempleau@example.com", browse: ["/help/getting-started/where-we-ship"],
    ask: [["Can I change the shipping address on order CK-100247?", "No — order is already Roasting (address changes only while Placed)"],
          ["Combien coûte la livraison au Canada ?", "In French: $12 flat for shop orders (subscriptions $6 per delivery)"]] },
  { name: "Priya (signed in)", email: "priya.demoson@example.com", browse: ["/help/billing-payments/subscription-on-hold"],
    ask: [["Why is my subscription on hold?", "Payment failed 3 times; update the card to resume"],
          ["How do I update my card?", "My Account > Payment methods"]] },
  { name: "Visitor D (anonymous, Spanish)", browse: ["/help/multilingual"],
    ask: [["¿Cómo cancelo mi suscripción?", "In Spanish: My Account > Subscriptions > Cancel, no fee"]] },
  { name: "Visitor E (anonymous)", browse: ["/help/getting-started/choosing-a-grind"],
    ask: [["Do you sell tea?", "Not covered → should hand off / say it doesn't know"],
          ["What grind should I use for a French press?", "Coarse / French press grind"]] },
  { name: "Sam (signed in, Copper Club)", email: "sam.placeholder@example.com", browse: ["/help/returns-refunds/where-is-my-refund"],
    ask: [["Where is my refund for order CK-100249?", "Requested, not yet issued (no refund tool yet → likely handoff)"],
          ["How many Beans do I have?", "1,250 Beans (no lookup tool yet → likely points to My Account)"]] },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function chatFrame(page) {
  for (let i = 0; i < 40; i++) {
    const f = page.frames().find((fr) => fr.url().includes("/app/index.html"));
    if (f && (await f.locator("textarea[data-message-input]").count())) return f;
    await sleep(500);
  }
  throw new Error("chat did not open");
}
const transcript = (f) => f.evaluate(() => document.body.innerText);

async function ask(f, question) {
  const before = await transcript(f);
  const box = f.locator("textarea[data-message-input]");
  await box.fill(question);
  await box.press("Enter");
  // wait for the reply: text grows, then stays the same for 6 s (max 90 s)
  let last = before, stableSince = Date.now(), start = Date.now();
  while (Date.now() - start < 90000) {
    await sleep(1000);
    const now = await transcript(f);
    if (now !== last) { last = now; stableSince = Date.now(); }
    else if (now.length > before.length + question.length + 5 && Date.now() - stableSince > 6000) break;
  }
  // everything after the last time our question appears = the AI's reply (the widget also repeats
  // each message as "Name: text", so drop those duplicate lines)
  const after = last.slice(last.lastIndexOf(question) + question.length);
  const seen = new Set(), out = [];
  for (let l of after.split("\n").map((x) => x.trim()).filter(Boolean)) {
    if (/^Message from|^Maximum of 500|^Powered by|^Today$/.test(l)) continue;
    l = l.replace(/^[^:]{2,40}: /, "");
    if (!seen.has(l)) { seen.add(l); out.push(l); }
  }
  return out.join(" ");
}

async function runCustomer(browser, c) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage();
  const result = { name: c.name, answers: [], error: null, ms: 0 };
  const t0 = Date.now();
  try {
    if (c.email) {
      await page.goto(`${SITE}/account?ada_test=1`);
      await page.click(`button:has-text("${c.email}")`);
      await page.waitForSelector('h1:has-text("Hi")', { timeout: 20000 });
    }
    for (const path of c.browse) { await page.goto(`${SITE}${path}?ada_test=1`); await sleep(1500); }
    await page.frameLocator('iframe[data-ada-frame="button"]').locator("button").first().click({ timeout: 30000 });
    const f = await chatFrame(page);
    await sleep(2500);
    for (const [q, expected] of c.ask) result.answers.push({ q, expected, got: await ask(f, q) });
  } catch (e) { result.error = e.message.split("\n")[0]; }
  result.ms = Date.now() - t0;
  await ctx.close();
  console.log(`${result.error ? "✗" : "✓"} ${c.name} (${Math.round(result.ms / 1000)} s)`);
  return result;
}

const browser = await chromium.launch();
const results = [];
for (let i = 0; i < CUSTOMERS.length; i += CONCURRENCY)
  results.push(...(await Promise.all(CUSTOMERS.slice(i, i + CONCURRENCY).map((c) => runCustomer(browser, c)))));
await browser.close();

let md = `# Simulated customers — ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC\n\nSite: ${SITE} · ${results.length} customers, ${CONCURRENCY} at a time · all marked as Ada test users\n\n`;
for (const r of results) {
  md += `## ${r.name}${r.error ? " — ERROR" : ""}\n`;
  if (r.error) md += `> ${r.error}\n\n`;
  for (const a of r.answers) md += `**Q:** ${a.q}\n\n**Expected:** ${a.expected}\n\n**Geo:** ${a.got || "_(no reply captured)_"}\n\n`;
}
fs.writeFileSync(OUT, md);
console.log(`Report: ${OUT}`);
