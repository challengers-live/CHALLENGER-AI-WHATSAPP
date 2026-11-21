import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://localhost",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-challenger-webhook-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const expectedSecret = Deno.env.get("CHALLENGER_WEBHOOK_SECRET");
  const suppliedSecret = req.headers.get("x-challenger-webhook-secret");

  if (!expectedSecret || !suppliedSecret || suppliedSecret !== expectedSecret) {
    return json({ error: "Unauthorized" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: "Server configuration is incomplete" }, 500);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Request body must be valid JSON" }, 400);
  }

  const groupId = body.group_id;
  const phoneHash = body.phone_hash;
  const displayName = body.display_name ?? null;
  const messageId = body.message_id;
  const category = body.category;
  const confidence = body.confidence ?? null;

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (typeof groupId !== "string" || !uuidPattern.test(groupId)) {
    return json({ error: "group_id must be a valid UUID" }, 400);
  }
  if (typeof phoneHash !== "string" || phoneHash.length < 32 || phoneHash.length > 128) {
    return json({ error: "phone_hash must be a precomputed hash (32-128 characters); raw phone numbers are not accepted" }, 400);
  }
  if (typeof messageId !== "string" || messageId.length < 1 || messageId.length > 200) {
    return json({ error: "message_id is required and must be at most 200 characters" }, 400);
  }
  if (typeof category !== "string" || ![
    "abuse", "harassment", "spam", "promotion", "other"
  ].includes(category)) {
    return json({ error: "category must be abuse, harassment, spam, promotion, or other" }, 400);
  }
  if (displayName !== null && (typeof displayName !== "string" || displayName.length > 100)) {
    return json({ error: "display_name must be a string of at most 100 characters" }, 400);
  }
  if (confidence !== null &&
      (typeof confidence !== "number" || !Number.isFinite(confidence) || confidence < 0 || confidence > 1)) {
    return json({ error: "confidence must be a number from 0 to 1 or null" }, 400);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // This calls the existing SECURITY DEFINER function using its verified signature:
  // process_violation(uuid, text, text, text, text, numeric)
  const { data, error } = await supabase.rpc("process_violation", {
    p_group_id: groupId,
    p_phone_hash: phoneHash,
    p_display_name: displayName,
    p_message_id: messageId,
    p_category: category,
    p_confidence: confidence,
  });

  if (error) {
    console.error("process_violation RPC failed:", error.message);
    return json({ error: "Moderation processing failed" }, 500);
  }

  const result = Array.isArray(data) ? data[0] : data;
  if (!result) {
    return json({ error: "Moderation function returned no result" }, 500);
  }

  return json({
    success: true,
    warning_count: result.new_warning_count,
    is_banned: result.is_banned,
    is_duplicate: result.is_duplicate,
    action_note: result.is_banned
      ? "Ban recorded in the database. No WhatsApp member-removal action was performed."
      : "Warning recorded in the database. No WhatsApp message was sent.",
  });
});
