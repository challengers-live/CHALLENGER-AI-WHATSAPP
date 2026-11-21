# CHALLENGER AI — Backend starter

This starter adds a protected server-to-server moderation endpoint compatible with the
verified SQL function signature:

`public.process_violation(uuid, text, text, text, text, numeric)`

## Included
- `supabase/functions/ai-moderator/index.ts`
- `supabase/config.toml`
- `.env.example`

## Important current limitations
- This endpoint records moderation decisions in Supabase only.
- It does not connect to WhatsApp, read messages, send warnings, or remove group members.
- An upstream, supported integration must provide a trusted event and a precomputed
  pseudonymous `phone_hash`.
- Do not send raw phone numbers to this endpoint.
- The webhook secret and Supabase service-role key must remain server-side.

## Deploy (after reviewing)
1. Install and sign in to the Supabase CLI.
2. From the project root, set Edge Function secrets in Supabase:
   `supabase secrets set CHALLENGER_WEBHOOK_SECRET=<long-random-secret> SUPABASE_SERVICE_ROLE_KEY=<service-role-key>`
   The service-role key must be copied only into the Supabase secret manager, never into
   GitHub source files or browser code.
3. Deploy:
   `supabase functions deploy ai-moderator --project-ref YOUR_PROJECT_REF`
4. Send a server-to-server POST with header `x-challenger-webhook-secret` and JSON body:
   `{ "group_id":"UUID", "phone_hash":"PRECOMPUTED_HASH", "display_name":"Member", "message_id":"provider-message-id", "category":"spam", "confidence":0.98 }`

## Before live use
- Add a real supported WhatsApp event source.
- Review the SQL function's global duplicate key (`message_id`) and global ban-list behavior.
- Add authenticated admin dashboard endpoints and explicit authorization policies.
- Rotate any secret that has ever been pasted into chat, browser code, or a public repository.
