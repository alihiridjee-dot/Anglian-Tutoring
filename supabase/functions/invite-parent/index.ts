// Supabase Edge Function: invite-parent
//
// "Or send it by email" on a student's Parents page, and "Not your card to
// use?" on their plan page. The student gives a parent's email address; the
// parent gets an email asking them to accept.
//
// Every rule lives in the database function invite_parent_by_email, called
// here as the student (their own token), so it decides as it always has: only
// a student may invite, ten invites an hour (claim_ai_request), never an
// account that isn't a parent's or a parent already linked. It now writes the
// invite for an address with no account too (20261202130328), and says whether
// an email is due: one per invite an hour, claimed in the same statement.
//
// This function only sends what that call returns. A failed send gives the
// claim back (emailed_at = null), so the next press tries again, and the
// student is told the email didn't go: the invite itself is still there.
//
// verify_jwt stays on (the default): only a signed-in student can call it.
//
// Required function secrets: RESEND_API_KEY, EMAIL_FROM, APP_URL
//   (already set for trial-code and new-student-alert)
// Auto-injected by the platform: SUPABASE_URL, SUPABASE_ANON_KEY,
//   SUPABASE_SERVICE_ROLE_KEY
//
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, HttpError, readBody, type Unchecked } from "../_shared/http.ts";
import type { InviteParentPayload } from "../_shared/contracts.ts";
import { admin } from "../_shared/clients.ts";
import { buildParentInviteEmail, type ParentInvite } from "./email.ts";

/** What invite_parent_by_email returns. */
interface InviteRow {
  status: string;
  invite_id?: string;
  has_account?: boolean;
  email_due?: boolean;
  student_name?: string;
}

/** What the app is told. `email` only on an invite: sent, sent within the hour, or failed. */
interface InviteAnswer {
  status: string;
  has_account?: boolean;
  email?: "sent" | "recent" | "failed";
}

async function send(to: string, invite: ParentInvite) {
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM")?.trim();
  const appUrl = Deno.env.get("APP_URL")?.trim();
  if (!key || !from || !appUrl) {
    throw new Error("RESEND_API_KEY, EMAIL_FROM or APP_URL not set");
  }
  const email = buildParentInviteEmail(invite, appUrl);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], ...email }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

async function handle(req: Request, body: Unchecked<InviteParentPayload>): Promise<InviteAnswer> {
  if (typeof body.email !== "string" || !body.email.trim()) {
    throw new HttpError(400, "Enter their email address.");
  }
  const email = body.email.trim().toLowerCase();

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) throw new HttpError(401, "Not signed in.");
  const asStudent = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } },
  );
  const { data, error } = await asStudent.rpc("invite_parent_by_email", { _email: email });
  if (error) {
    // The function's own refusals (a bad address, inviting yourself, not
    // signed in) are worded for the student; anything else is not.
    if (error.code === "42501") throw new HttpError(401, error.message);
    if (error.code === "22023") throw new HttpError(400, error.message);
    throw new Error(`invite_parent_by_email: ${error.message}`);
  }
  const row = data as InviteRow;
  if (row.status !== "invited") return { status: row.status };

  const answer: InviteAnswer = { status: "invited", has_account: !!row.has_account };
  if (!row.email_due) return { ...answer, email: "recent" };

  try {
    await send(email, {
      studentName: row.student_name ?? "A student",
      parentEmail: email,
      hasAccount: !!row.has_account,
    });
    return { ...answer, email: "sent" };
  } catch (err) {
    // No addresses in the log: the invite's id is enough to find it.
    console.error(
      `invite-parent: invite ${row.invite_id}:`,
      err instanceof Error ? err.message : String(err),
    );
    if (row.invite_id) {
      const { error: undoError } = await admin()
        .from("parent_link_invites")
        .update({ emailed_at: null })
        .eq("id", row.invite_id);
      if (undoError) console.error(`invite-parent: undo claim: ${undoError.message}`);
    }
    return { ...answer, email: "failed" };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const body = await readBody<InviteParentPayload>(req);
    const result = await handle(req, body);
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    const message =
      err instanceof HttpError ? err.message : "Something went wrong. Please try again.";
    if (!(err instanceof HttpError)) console.error("invite-parent:", err);
    return new Response(JSON.stringify({ error: message }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
