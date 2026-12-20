# Demo customers

All 50 customers are fictional and use `@example.com` emails (a domain reserved for examples, so nothing is ever sent).
Sign in as any of them at `/account`: no password, just the email. Reset everything by running `supabase/seed.sql` again.

The first 8 are built for specific exercises. Dates are relative to the day you ran the seed.

| Customer | Email | Situation | Good for practising |
|---|---|---|---|
| C-1001 Maya Testwell | maya.testwell@example.com | Copper Club. Explorer plan `SUB-20417` renews in 5 days. Shop order `CK-100245` is **Shipped**, arriving in 2 days. | Order status/tracking tool; Copper Club audience; unlimited skips |
| C-1002 Jordan Sample | jordan.sample@example.com | Starter `SUB-20418`. Order `CK-100246` shows **Delivered** 4 days ago. | "My order never arrived" Playbook; refund request; handoff |
| C-1003 Priya Demoson | priya.demoson@example.com | Roaster's Choice `SUB-20419` is **on hold** after failed payments. | API refusal `not_active`; billing handoff (release hold in console) |
| C-1004 Luc Exempleau | luc.exempleau@example.com | Canada. Order `CK-100247` is **Roasting**. | Address change refused (`too_late`); Canada shipping knowledge; French |
| C-1005 Sam Placeholder | sam.placeholder@example.com | Copper Club. Refund `RF-5001` **issued** for `CK-100248`; refund `RF-5002` **requested** for `CK-100249`. $10 store credit, 1,250 Beans. | "Where's my refund?" tool; Beans/store credit lookup |
| C-1006 Avery Fictional | avery.fictional@example.com | Subscription `SUB-20420` **cancelled**, no orders. | Win-back answers; "no data" branches |
| C-1007 Noor Mockley | noor.mockley@example.com | Order `CK-100250` just **Placed**. | Address change and cancel succeed |
| C-1008 Theo Trialson | theo.trialson@example.com | Canada, Copper Club. `SUB-20421` **paused**, 3 skips in a row. | Pause/resume questions; Copper Club perks |

Customers C-1009 to C-1050 are random: mixed plans and statuses, about 30% in Copper Club, about 20% in Canada.
Find any of them in `/console` (search by name, email, C-#### or CK-######).
