# CouponDS V5 portals

Routes: `/#customer` (default), `/#admin`, `/#lab` (existing local DSA simulator). Cloud redemptions are simulated, not actual sales or payments. The local lab remains independent and its existing localStorage is preserved.

## Deployment checklist

1. Verify the dedicated Discount And Coupan Code Supabase project is healthy. Inspect existing schema before applying `database/portals.sql` once. The migration creates namespaced tables and a restricted atomic redemption function; it does not migrate or delete the local lab catalog.
2. Set `VITE_COUPONDS_URL` and `VITE_COUPONDS_PUBLISHABLE_KEY` (modern publishable key, never service_role or secret) in the hosting environment. Confirm allowed Auth redirect URLs and email confirmation settings.
3. Register and confirm the intended administrator account. The project owner must grant membership to its verified Auth user UUID in `public.couponds_admins` via the trusted SQL editor. Do not grant membership based on client metadata or public signup. No admin is provisioned by default.
4. Test two independent accounts: customer cannot insert/update offers or grant membership, cannot view another customer receipt, cannot exceed usage limits, cannot redeem twice; admin can create/edit/deactivate offers and inspect recent activity. Test concurrent redemption against the final remaining coupon, auth expiry and sign out. Admin reporting is limited to the loaded 200 offers and 100 recent receipts. The browser holds the auth session only in memory; refresh requires login again.
5. Run npm test and npm run build, then verify both portal routes in a browser before merging or deploying. Do not replace the V4 production site until cloud configuration and role enforcement are verified.
