# CHALLENGER AI WhatsApp Manager — Starter UI

This folder contains the first dashboard UI prototype.

## Open
Open `index.html` in a browser. It runs locally and uses demo data only.

## Important status
- No WhatsApp account is connected.
- No messages are read or sent.
- No group is monitored or moderated.
- The switches are visual preview controls only.
- No Supabase credentials or WhatsApp session data are needed.

## Next implementation stages
1. Inspect and verify the existing Supabase schema and RLS policies.
2. Add a secure server-side API and admin authentication.
3. Add AI draft generation and an approval queue.
4. Evaluate supported WhatsApp integrations and their limitations before enabling any live actions.

Never place Supabase service-role keys, access tokens, OTPs, or WhatsApp session credentials in browser code.
