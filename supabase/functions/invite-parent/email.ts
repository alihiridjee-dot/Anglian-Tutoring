// The email the invite-parent function sends a student's parent.
//
// Pure — no Deno, no network — so the wording is tested from bun
// (src/lib/parents/parentInviteEmail.test.ts) and the function only has to
// deliver it.

export interface Email {
  subject: string;
  text: string;
  html: string;
}

export interface ParentInvite {
  /** The student's name as their profile has it. */
  studentName: string;
  /** The address the invite went to: the parent signs up or logs in with it. */
  parentEmail: string;
  /** Whether that address already has a parent account. */
  hasAccount: boolean;
}

const BRAND = "Anglia Educate";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Where the button goes. A parent with an account logs in and lands on the
 * page with the invite. One without signs up as a parent, with no code to
 * type: the invite is addressed to this mailbox, so verifying it is enough.
 */
export function inviteLink(invite: ParentInvite, appUrl: string): string {
  return invite.hasAccount
    ? `${appUrl}/parents`
    : `${appUrl}/auth?mode=signup&invited=1&redirect=%2Fparents`;
}

export function buildParentInviteEmail(invite: ParentInvite, appUrl: string): Email {
  const name = invite.studentName.trim() || "A student";
  const link = inviteLink(invite, appUrl);
  const subject = `${name} has invited you to ${BRAND}`;
  const before = [
    `Hi,`,
    `${name} has invited you to follow their progress on ${BRAND}, their science tutoring.`,
    `Once you accept, you can see their grades, their marked work and how their week is going.`,
  ];
  const step = invite.hasAccount
    ? `Log in with this email address (${invite.parentEmail}) and press Accept.`
    : `Make a parent account with this email address (${invite.parentEmail}), then press Accept. It takes a minute.`;
  const after = [
    `If you don't know ${name}, ignore this email. Nothing is shared unless you accept, and the invite ends in 14 days.`,
  ];
  const button = invite.hasAccount ? "See the invite" : "Make my parent account";

  const p = (s: string) => `<p style="margin:0 0 14px">${escapeHtml(s)}</p>`;
  const html = [
    `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#1c2333;max-width:560px">`,
    ...before.map(p),
    p(step),
    `<p style="margin:6px 0 20px"><a href="${escapeHtml(link)}" style="display:inline-block;background:#1c2333;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:10px">${escapeHtml(button)}</a></p>`,
    ...after.map(p),
    `<p style="margin:24px 0 0;color:#5b6475;font-size:13px">${BRAND}</p>`,
    `</div>`,
  ].join("");

  const text = [...before, step, `${button}: ${link}`, ...after, BRAND].join("\n\n");
  return { subject, text, html };
}
