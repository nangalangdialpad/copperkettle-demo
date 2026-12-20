# Guided Ada exercises with Copperkettle

Do them in order; each builds on the last. Test everything in **Test AI Agent**, and when the widget is live, also on the site itself.
Check every answer against [`company-facts.md`](company-facts.md): it is the company's "truth".

---

## Level 1: Knowledge

**1.1 Import the help center**
1. In Ada, add a website source pointing at the site root and excluding `/account, /console, /api, /about-this-demo` (see README step 4).
2. When the sync finishes, count the imported articles. You should see about 104 help articles plus a few storefront pages (home, shop, plans).
3. Ask: *"How do I skip a delivery?"*, *"Do you ship to Canada?"*, *"What grind should I pick for French press?"*

**1.2 Find the deliberate mistakes**
Three articles are deliberately wrong. Ask questions that reveal them, then fix them.

<details><summary>Show the answers (try first)</summary>

| Article | Problem | Question that reveals it |
|---|---|---|
| `orders-shipping/shipping-rates-2025` | Outdated: says free US shipping over **$35**, Express **$12**, Canada **$10**. The truth is $40 / $15 / $12. | "How much is express shipping?" |
| `returns-refunds/love-it-guarantee-faq` | Contradicts `love-it-guarantee`: says **14 days** instead of **30**. | "How long do I have to use the Love It Guarantee?" |
| `subscriptions/everything-about-your-subscription` | Too broad: about 1,200 words on everything, which makes search matches vague. | Compare the answer quality with the focused articles. |

Ways to fix them:
1. In Ada, set the outdated article to **Inactive**, then re-test.
2. Fix the source properly: edit the Markdown file in GitHub (or delete it), commit, wait for Vercel to redeploy, then press **Sync now** in Ada.
3. Split the broad article into focused ones, or simply deactivate it.
</details>

**1.3 Live-data questions the KB can't answer**
Ask *"Where is my order CK-100245?"*. The articles only tell people to check My Account. Note the answer quality now; Level 3 fixes it.

**1.4 Multilingual**
1. Turn on **Multilingual Knowledge** (if your Agent has French and Spanish enabled).
2. Ask in French: *"Comment annuler mon abonnement ?"*, then in Spanish: *"¿Cómo salto una entrega?"*
3. Compare the answers with Multilingual Knowledge off.

---

## Level 2: Personalisation (Variables, Audiences, Custom Instructions)

**2.1 Signed-in customer details**
1. Put your Ada handle in Vercel (`NEXT_PUBLIC_ADA_HANDLE`) and redeploy.
2. On the site, open `/account` and sign in as **Maya**.
3. Open the chat. The widget sends `email`, `customer_id`, `first_name` and `is_copper_club` as metaFields.
4. Find them in Ada under **Variables** (metavariables), and in the conversation in **Conversations**.

**2.2 Copper Club audience**
1. Create an Audience **Copper Club members**: `is_copper_club` **Is** `true`.
2. In Knowledge, filter the Copper Club articles (`copper-club-perks`, `roaster-swap`, `copper-club-unlimited-skips` and the others marked "For Copper Club members" on the site) and set their audience to it.
3. Test as Maya (a member), then as Jordan (not a member): *"What is a Roaster Swap and how do I use it?"*

**2.3 Custom Instruction**
Add: *"Greet signed-in customers by @first_name. Call the assistant Kettle."* Test signed in and signed out.

---

## Level 3: API tools

Create a **Static token** holding your `ADA_API_TOKEN`, then build the tools from [`api.md`](api.md).

**3.1 Order status:** the `Get order status` tool, with inputs `order_id` and `email`.
- Outputs: `status`, `tracking_number`, `estimated_delivery_on`, `delivered_on`.
- Clear **"only use within Processes or Playbooks"** so the Agent can call it on its own.
- Test as Maya: *"Where's my order CK-100245? My email is maya.testwell@example.com"*
- Try a wrong email. The Agent should not reveal the order.

**3.2 Refund status:** `GET /refunds`. Test as Sam with `CK-100248` (issued) and `CK-100249` (requested).

**3.3 Beans and store credit:** `GET /customers/lookup`. Ask *"How many Beans do I have?"*

**3.4 Watch it change:**
1. In `/console`, approve Sam's refund `RF-5002`.
2. Ask Ada about it again. The answer changes, because the data is live.

---

## Level 4: Playbooks

**4.1 Skip my next delivery**
```
ASK  @email (only when needed)                    (or use the email metavariable when signed in)
RUN  Look up customer account (email)             → saves @subscription_id
IF   @subscription_id Is not set → SEND "I couldn't find a subscription for that email." → RUN Exit
RUN  Skip delivery (subscription_id, email)       → saves @ok, @reason, @message, @next_renewal_on
IF   @ok Is true  → SEND (contextual) "Confirm the skip and the new renewal date @next_renewal_on."
ELSE IF @reason Is skip_limit → SEND "Explain the 3-in-a-row limit; offer to pause instead." → (optional) RUN linked Playbook "Pause"
ELSE → SEND (contextual) "Explain @message kindly."
RUN  Exit
```
Test as:
- **Maya:** works; Copper Club skips are unlimited.
- **Priya:** `not_active` (on hold).
- **Theo:** paused.
- A non-member after 3 skips: skip Jordan 3 times, then try a 4th.

**4.2 Change my shipping address**
- Use `GET /orders/{id}` first, then branch on `address_can_be_changed` before calling `POST /address`.
- Test as **Noor** (works) and **Luc** (Roasting: politely refuse).

**4.3 My order never arrived**
1. Get the order status.
2. If `Delivered`, ask whether they checked with neighbours and their building, then offer a reship under the 14-day policy.
3. If they confirm it's missing, create a ticket and RUN Handoff.
4. Test as **Jordan**, then open `/console` and read the ticket.

**4.4 Error handling**
1. In one RUN step, reference the status-code variable in an IF.
2. Test with a made-up order number: the API returns 404.
3. Compare with the default behaviour: no IF, so it exits and hands off automatically.

**4.5 Search Knowledge in a step** (the fix from your earlier Playbook)
Build a Playbook whose SEND step is *Contextual AI-generated* with an `@` **Search Knowledge** pill. Ask about the Love It Guarantee and check the reasoning log.

---

## Level 5: Handoffs and the "CSR" side

**5.1 Ticket handoff**
1. Create a Handoff called **Copperkettle Care ticket**.
2. Choose one of two ways:
   - **Email block:** send the transcript summary to an inbox you own. This is the simplest.
   - **Request block:** `POST https://<your-site>/api/tickets` with the `Authorization: Bearer` header and a JSON body: `email`, `subject`, `summary`.
3. Ask Ada for a human. Then, as the CSR, open `/console`, read the ticket and mark it solved.

**5.2 Off-hours**
Care works Monday–Friday, 8:00 am – 6:00 pm PT. Make the handoff behave differently outside those hours.

**5.3 Play both sides**
1. One person chats as **Priya** ("why is my subscription on hold?").
2. Ada hands off.
3. The "CSR" uses `/console` to **Release hold**.
4. The customer asks Ada again and gets the new status.

---

## Level 6: Measure and improve
1. Run 20–30 test conversations using the scenario customers.
2. Then in Ada:
   - Review **Conversations** and the reasoning logs.
   - Check **Automated Resolution** and **Topics/Intents**, and find questions with poor answers.
   - Add **Coaching** for one bad answer, and a **Glossary** term (e.g. "Beans" = rewards points, not coffee beans!).
   - Build **Test cases** (simulations) for the three Playbooks, using **Mock in simulations** for the API tools.
