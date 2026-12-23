# MYFU Café: Permission Matrix

Roles in the database: owner, admin, manager, cashier, kitchen, barista, baker, hr, accounting, customer (no account needed to order).

What is **verified** from the live database:
| Area | Who | How enforced |
|---|---|---|
| Place / track an order | anyone (token or order no. + phone) | RPC `place_order`, `track_order`, `find_order` |
| Menu, categories, site content writes | owner, admin (deleting products: owner only) | RLS |
| Business settings, theme, POS preferences | owner, admin | RLS |
| Product costs, item costs | owner | RLS |
| Mark an order paid at the counter | owner, admin, manager, cashier | RPC `mark_order_paid` |
| Record an online payment | server only (service role) | `apply_online_payment` |
| Face data, kiosk devices, payment events | nobody from the browser | RLS, no policy |
| Audit log | read by authorized roles; cannot be edited or deleted | RLS + trigger |

The exact role list for each of the ~70 other RPCs (void, close shift, approve leave, set staff role, etc.) is checked inside each function. It is not yet summarized here as a full table; the function bodies in `supabase/migrations/` are the authority. Writing this table fully and testing every cell is listed in KNOWN_ISSUES.

Principle: a higher role does not automatically inherit everything. Shift closing is Manager only. Admin does not get Owner powers.
