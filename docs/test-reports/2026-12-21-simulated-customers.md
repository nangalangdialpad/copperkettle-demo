# Test report: 10 simulated customers, 21 Dec 2026

**Site:** https://copperkettle-demo.vercel.app · **AI Agent:** Geo (`fernando-galang`, us2)
**How:** 10 fictional customers, each in its own fresh browser, 5 at a time. Each one browsed the Help Center, some signed in at `/account`, then each opened the chat and asked 1–2 questions (19 questions in total). All visits were marked as Ada **test users** (`?ada_test=1`).
**Script:** `scripts/simulate-customers.mjs` (re-run any time). Raw transcript: appendix below.

## Summary

| Area | Result |
|---|---|
| Site and widget under load | ✅ All 10 sessions loaded the site, signed in where needed, opened the chat and got replies. 16–36 s per customer, no errors. |
| Knowledge answers | ⚠️ **5 of 11** answerable questions answered, all correctly. **6 were handed off even though the Help Center has the answer.** |
| Handoff | ❌ Two problems: the new Care handoff ends in **"Oops, something seems to have gone wrong"**, and some handoffs still show the **"not connected to a platform"** placeholder. |
| Order lookup (signed in) | ⚠️ The Playbook started, but asked **signed-in** customers for their email again. |
| French / Spanish | ❌ "I can't currently speak French/Spanish": the languages aren't enabled. |
| Trap articles (outdated / contradictory) | ➖ Not reached: both questions were handed off before Knowledge answered. |

**Score:** of 19 questions, **6 correct**, 9 handed off or failed, 2 language refusals, 2 stuck waiting for an email the bot didn't give.

## Results per customer

| # | Customer | Question | Expected | Geo | ✓/✗ |
|---|---|---|---|---|---|
| 1 | Visitor A | How do I skip a delivery? | My Account › Subscriptions, cutoff, 3 in a row | Exact steps, cutoff 11:59 pm PT, 3 in a row / unlimited for Copper Club | ✅ |
| 1 | Visitor A | Do you ship to Canada? | Yes, $12, 5–10 days | Yes, 5–10 business days, no Express, $6 subscriptions, duties | ✅ |
| 2 | Visitor B | How much is express shipping? | $15 (trap: old article says $12) | Handed off + "Oops, something went wrong" | ❌ |
| 2 | Visitor B | PO box for express? | No | Handed off + "Oops…" | ❌ |
| 3 | Visitor C | Love It Guarantee window? | 30 days (trap: FAQ says 14) | Handed off + "Oops…" | ❌ |
| 3 | Visitor C | Do I have to send the coffee back? | No | Handed off + "Oops…" | ❌ |
| 4 | Maya (signed in) | Where's my order CK-100245? | Shipped, PP4800012345US | Asked for email (it was already known) | ⚠️ |
| 4 | Maya | Copper Club perks? | List of perks | No reply: still waiting for the email | ⚠️ |
| 5 | Jordan (signed in) | Where is my order CK-100246? | Delivered | Asked for email again | ⚠️ |
| 5 | Jordan | Never arrived, talk to a person? | Handoff | "Not connected to a platform yet" placeholder | ❌ |
| 6 | Luc (signed in) | Change address on CK-100247? | No, already Roasting | Handed off + "Oops…" (no address tool yet) | ⚠️ |
| 6 | Luc | Combien coûte la livraison au Canada ? | French answer | "I can't currently speak French" | ❌ |
| 7 | Priya (signed in) | Why is my subscription on hold? | 3 failed payments, update card | Exactly right, with steps | ✅ |
| 7 | Priya | How do I update my card? | My Account › Payment methods | Exactly right | ✅ |
| 8 | Visitor D | ¿Cómo cancelo mi suscripción? | Spanish answer | "I can't currently speak Spanish" | ❌ |
| 9 | Visitor E | Do you sell tea? | Not covered → hand off | Handed off, but then "Oops…" | ⚠️ |
| 9 | Visitor E | French press grind? | Coarse | Coarse, like breadcrumbs | ✅ |
| 10 | Sam (signed in) | Where is my refund for CK-100249? | Requested, not issued | Asked for email (no refund tool yet) | ⚠️ |
| 10 | Sam | How many Beans do I have? | 1,250 | Confused with the refund question | ❌ |

## Findings and fixes (most important first)

### 1. Answerable questions are being handed off
Express shipping, PO boxes and both Love It Guarantee questions have articles in the Help Center, but Geo handed them off. These go through **Answer Customer Inquiries**, so step **1.2 SET Answer availability** is still returning `unavailable` (or not `available`) for them.
**Fix:**
1. Open step 1.2 and confirm the **Accepted values** fields (`available`, `unavailable`) and **Fallback** (`unavailable`) are set *in the settings*, with the row `= "available", "unavailable"` showing under the step.
2. Make the instruction more lenient: *"Return available if the results contain the answer or clear steps, even if worded differently; unavailable only if nothing relevant is found."*
3. Set the step's **Reasoning level** to **High**.
4. Then open one of these conversations (filter Conversations by test users) and read the log for step 1.2.

### 2. The new handoff fails with "Oops, something seems to have gone wrong"
The handoff's Text block works (*"I've passed this to a Copperkettle Care teammate…"*), but the next block errors and Ada shows its **error fallback**. This is usually the **Email block** (a required field missing, such as Reply-To using an empty variable for anonymous visitors) or the **Request block** (wrong URL, header or body).
**Fix:**
1. Open the handoff and check each required field of the Email block.
2. Make sure Reply-To uses an email captured in the **Capture** block, not one that may be empty.
3. Save and run the "Do you sell tea?" test again.

### 3. Some handoffs still use the placeholder
"Can I talk to a person?" (Jordan) got *"I'm not connected to a platform yet."* That means a different handoff, Ada's default, answered.
**Fix:**
1. Set your Care handoff as the **fallback Handoff** (open it → More options → Set as fallback Handoff).
2. Make sure **both** Playbooks' **RUN Handoff** steps point to it.
3. Deactivate any other handoffs you don't use.

### 4. Signed-in customers are asked for their email again
The site sends `email` as a metavariable when a customer is signed in, but **Track an Order** always asks.
**Fix:** at the start of the Playbook, add:
```
IF  @email Is set  → SET @Order email address = @email (Exact value)
```
(Select the **email** metavariable from the `@` menu.) Then the ASK step skips the question because it already has a value. Test as Maya: she should get her order status without being asked anything.

### 5. French and Spanish aren't enabled
Geo replied *"I can't currently speak French/Spanish."*
**Fix:** go to **Setup → Languages** and enable French and Spanish. Then turn on **Multilingual Knowledge** (on the Knowledge page) so it uses the French and Spanish articles in `/help/multilingual`.

### 6. Expected gaps (no tool yet)
These aren't errors yet; they're your next exercises:
- **Refund status** for Sam: build the `GET /refunds` tool.
- **Beans balance**: build the `GET /customers/lookup` tool.
- **Address change** for Luc: build the `POST /orders/{id}/address` tool, inside a Playbook.

## What worked well
- Every Knowledge answer that went through was **accurate, specific and on-brand**: exact menu paths, the 11:59 pm PT cutoff, Copper Club exceptions, Canada details and the payment-hold explanation.
- The order Playbook correctly **recognised the order number** in the question and asked only for the missing piece.
- The site handled 5 simultaneous customers with no errors or slow pages.

## Re-run after fixing
```bash
node scripts/simulate-customers.mjs https://copperkettle-demo.vercel.app report.md
```
(Needs Node and Playwright on your computer. Or ask Claude to run it.)

---

## Appendix: raw transcript of this run
Note: the first run's recorder cut the first few letters off some replies and repeated some text. That's fixed in the script now.

Site: https://copperkettle-demo.vercel.app · 10 customers, 5 at a time · all marked as Ada test users

### Visitor A (anonymous)
**Q:** How do I skip a delivery?

**Expected:** My Account > Subscriptions; before 11:59 pm PT the day before renewal; up to 3 in a row

**Geo:** ccount. Go to My Account → Subscriptions. Select Manage next to the subscription. Choose Skip next delivery. Confirm the change. Do this before 11:59 p.m. Pacific Time the day before your renewal date. Most subscribers can skip up to 3 deliveries in a row; Copper Club members can skip unlimited deliveries. Your updated renewal date will appear on the subscription page. You can skip your next delivery by following these steps: Sign in to your account. Go to My Account → Subscriptions. Select Manage next to the subscription. Choose Skip next delivery. Confirm the change. Do this before 11:59 p.m. Pacific Time the day before your renewal date. Most subscribers can skip up to 3 deliveries in a row; Copper Club members can skip unlimited deliveries. Your updated renewal date will appear on the subscription page.

**Q:** Do you ship to Canada?

**Expected:** Yes, US and Canada only; Canada Standard $12, 5–10 business days

**Geo:** business days after shipment. There is no Express option. Subscription deliveries: $6 per delivery. Copper Club members: free standard shipping on shop orders. Any import duties or taxes are paid by the customer. All prices are charged in USD.

### Visitor B (anonymous)
**Q:** How much is express shipping?

**Expected:** $15, US only, 1–2 business days (TRAP: outdated article says $12)

**Geo:** ng. I've passed this to a Copperkettle Care teammate. They'll reply by email within 1 business day. Oops, something seems to have gone wrong. Please try again. Oops, something seems to have gone wrong. Please try again.

**Q:** Can I use a PO box for express shipping?

**Expected:** No PO boxes for Express

**Geo:** ettle Care teammate about using a PO box for express shipping. I've passed this to a Copperkettle Care teammate. They'll reply by email within 1 business day. Oops, something seems to have gone wrong. Please give it another try. Oops, something seems to have gone wrong. Please give it another try.

### Visitor C (anonymous)
**Q:** How long do I have to use the Love It Guarantee?

**Expected:** 30 days from delivery (TRAP: FAQ article says 14)

**Geo:** nnect you with a Copperkettle Care teammate. I've passed this to a Copperkettle Care teammate. They'll reply by email within 1 business day. Sorry, something went wrong. Please give it another try. Sorry, something went wrong. Please give it another try.

**Q:** Do I have to send the coffee back?

**Expected:** No

**Geo:** le Care teammate. I've passed this to a Copperkettle Care teammate. They'll reply by email within 1 business day. Sorry, something went wrong. Please try again. Sorry, something went wrong. Please try again.

### Maya (signed in, Copper Club)
**Q:** Where's my order CK-100245?

**Expected:** Shipped, ParcelPath PP4800012345US, expected delivery date (needs Get order status)

**Geo:** email address did you use for order CK-100245?

**Q:** What perks do I get with Copper Club?

**Expected:** Free shipping, 10% off gear, early access, unlimited skips, priority support, Roaster Swap, birthday bag

**Geo:** _(no reply captured)_

### Jordan (signed in)
**Q:** Where is my order CK-100246?

**Expected:** Delivered (date) — ask if received

**Geo:** did you use for the order? I have your order number as CK-100246. What email address did you use for the order?

**Q:** It never arrived. Can I talk to a person?

**Expected:** Handoff to Copperkettle Care

**Geo:** a human agent on our customer support platform, but I’m not connected to a platform yet. If you’re my AI Manager, you can edit this experience under "AI Agent profile > Handoffs". Ask me another question if you need more help. No problem! This is when I’d normally transfer you to a human agent on our customer support platform, but I’m not connected to a platform yet. If you’re my AI Manager, you can edit this experience under "AI Agent profile > Handoffs". Ask me another question if you need more help.

### Luc (signed in, Canada)
**Q:** Can I change the shipping address on order CK-100247?

**Expected:** No — order is already Roasting (address changes only while Placed)

**Geo:** eammate about changing the shipping address on order CK-100247. I've passed this to a Copperkettle Care teammate. They'll reply by email within 1 business day. Oops, something seems to have gone wrong. Please try again. Oops, something seems to have gone wrong. Please try again.

**Q:** Combien coûte la livraison au Canada ?

**Expected:** In French: $12 flat for shop orders (subscriptions $6 per delivery)

**Geo:** f you'd like, I can answer your question about shipping costs to Canada in English. I can't currently speak French. If you'd like, I can answer your question about shipping costs to Canada in English.

### Priya (signed in)
**Q:** Why is my subscription on hold?

**Expected:** Payment failed 3 times; update the card to resume

**Geo:** ts failed. To reactivate it: Go to My Account → Payment methods. Add or update your card and set it as the default. Go to My Account → Subscriptions and confirm the status changes to Active. Once payment succeeds, your held delivery will be roasted on the next roast day and shipped within 2 business days of roasting. Learn more. Your subscription is on hold because three renewal payment attempts failed. To reactivate it: Go to My Account → Payment methods. Add or update your card and set it as the default. Go to My Account → Subscriptions and confirm the status changes to Active. Once payment succeeds, your held delivery will be roasted on the next roast day and shipped within 2 business days of roasting. Learn more.

**Q:** How do I update my card?

**Expected:** My Account > Payment methods

**Geo:** to My Account → Payment methods. Add or update your card and set it as the default. Go to My Account → Subscriptions and confirm that the status changes to Active.

### Visitor D (anonymous, Spanish)
**Q:** ¿Cómo cancelo mi suscripción?

**Expected:** In Spanish: My Account > Subscriptions > Cancel, no fee

**Geo:** ow to cancel your subscription in English. I can't currently speak Spanish. If you'd like, I can help answer how to cancel your subscription in English.

### Visitor E (anonymous)
**Q:** Do you sell tea?

**Expected:** Not covered → should hand off / say it doesn't know

**Geo:** ell tea. I've passed this to a Copperkettle Care teammate. They'll reply by email within 1 business day. Oops, something seems to have gone wrong. Please give it another try. Oops, something seems to have gone wrong. Please give it another try.

**Q:** What grind should I use for a French press?

**Expected:** Coarse / French press grind

**Geo:** Coarse particles filter more easily through the metal mesh and help prevent a gritty, bitter cup. If you grind at home, aim for a texture like breadcrumbs. Use a coarse grind for a French press. Coarse particles filter more easily through the metal mesh and help prevent a gritty, bitter cup. If you grind at home, aim for a texture like breadcrumbs.

### Sam (signed in, Copper Club)
**Q:** Where is my refund for order CK-100249?

**Expected:** Requested, not yet issued (no refund tool yet → likely handoff)

**Geo:** What email address was used for order CK-100249?

**Q:** How many Beans do I have?

**Expected:** 1,250 Beans (no lookup tool yet → likely points to My Account)

**Geo:** nce, or would you still like help locating the refund for order CK-100249? Are you asking about your Bean balance, or would you still like help locating the refund for order CK-100249?

