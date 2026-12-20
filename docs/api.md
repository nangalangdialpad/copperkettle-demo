# Copperkettle API, for Ada API tools

Base URL: `https://<your-site>/api`
Auth: every request needs the header `Authorization: Bearer <ADA_API_TOKEN>`. In Ada, create a **Static** token
(Config → AI Agent → Tools → Manage tokens) and reference it with `@` in each tool's headers.

Design choices that match Ada's API tool rules:
- JSON in, JSON out, flat fields with short names, so outputs are easy to pick with JMESPath.
- **No pagination.** Ada only reads the first page, so lists return at most 10 items.
- **Identity check:** order and subscription endpoints need the customer's `email` and return *not found* unless the email matches. Collecting both is good Playbook practice.
- **Two kinds of "no":**
  - **HTTP 404 / 400 / 401** means the call failed. In a Playbook RUN step, Ada's default is to exit the Playbook and hand off, unless you handle the status code yourself.
  - **HTTP 200 with `"ok": false`** is a business rule saying no (too late to skip, outside the refund window, and so on). It comes with a `reason` code and a customer-friendly `message`, so you can branch with IF/ELSE.

---

## 1. Look up a customer
`GET /customers/lookup?email={email}`

| Output | Example |
|---|---|
| `customer_id` | `C-1001` |
| `first_name` | `Maya` |
| `is_copper_club` | `true` |
| `beans_balance` / `beans_value` | `340` / `$15.00` |
| `store_credit` | `$0.00` |
| `subscription_id`, `subscription_plan`, `subscription_status`, `next_renewal_on` | `SUB-20417`, `Explorer`, `active`, `2026-12-25` |

**Ada tool:** Name `Look up customer account`. Description: *"Finds a Copperkettle customer by email. Use it to get their Beans balance, store credit, Copper Club status or subscription ID and next renewal date."* Input `email`.

## 2. List a customer's recent orders
`GET /customers/{customer_id}/orders`. Returns `order_count`, `latest_order_id`, `latest_order_status`, and `orders[]` (up to 10, newest first: `order_id`, `status`, `placed_on`, `total`, `estimated_delivery_on`).
JMESPath ideas: `latest_order_id`, `orders[0].status`, `orders[*].order_id`.

## 3. Get an order (status and tracking)
`GET /orders/{order_id}?email={email}`

Outputs:
- `status`: Placed, Roasting, Packed, Shipped, Delivered, Cancelled or Refunded
- `tracking_number`, `carrier`, `estimated_delivery_on`, `delivered_on`, `ship_to`, `total`, `items_summary`
- `address_can_be_changed`, `can_be_cancelled`

**Ada tool:** `Get order status`. Description: *"Gets the status, tracking number and delivery date of a Copperkettle order. Needs the order number (CK-######) and the email on the order."* Inputs `order_id`, `email`.

## 4. Change the shipping address on an order
`POST /orders/{order_id}/address`. Body: `{"email": "...", "ship_to": "..."}`
Allowed only while the order is `Placed`. Otherwise it returns `ok:false, reason:"too_late"`.

## 5. Cancel a shop order
`POST /orders/{order_id}/cancel`. Body: `{"email": "..."}`. Allowed only while `Placed`; otherwise `reason:"too_late"`.

## 6. Get a subscription
`GET /subscriptions/{subscription_id}?email={email}`
Outputs:
- `plan`, `coffee`, `grind`, `frequency`, `status`, `price_per_delivery`
- `next_renewal_on`, `change_cutoff_on`, `paused_until`
- `skips_in_a_row`, `skip_limit`

## 7. Skip the next delivery
`POST /subscriptions/{subscription_id}/skip`. Body: `{"email": "..."}`
Rules:
- The subscription must be active.
- It must be before the cutoff.
- No more than 3 skips in a row, unless the customer is in Copper Club.

Refusal reasons: `not_active`, `past_cutoff`, `skip_limit`. On success it returns `next_renewal_on`.

## 8. Pause a subscription
`POST /subscriptions/{subscription_id}/pause`. Body: `{"email": "...", "months": 1|2|3}`
Refusal reasons: `invalid_months`, `not_active`. On success it returns `paused_until`, `resumes_on`.

## 9. Refund status / request a refund
- `GET /refunds?order_id={order_id}&email={email}`
  - Returns `has_refund`, `refund_id`, `refund_status`, `amount`, `issued_on`, `expected_by`.
  - `refund_status` is requested, issued or declined.
- `POST /refunds`. Body: `{"order_id": "...", "email": "...", "reason": "..."}`
  - Rules: the order must be Delivered, within the last 30 days, and have no earlier refund.
  - Refusal reasons: `not_delivered`, `outside_window`, `already_requested`.
  - New requests show up in `/console`, where you approve or decline them as the "CSR".

## 10. Create a support ticket (a home-made handoff)
`POST /tickets`. Body: `{"email": "...", "subject": "...", "summary": "..."}` → `ticket_id`.
The ticket appears in `/console` under **Latest handoff tickets**. Use it to practise handing a conversation to a human, with a summary, without a real helpdesk.

---

### Quick test from a terminal
```bash
curl -H "Authorization: Bearer $ADA_API_TOKEN" "https://<your-site>/api/orders/CK-100245?email=maya.testwell@example.com"
```
