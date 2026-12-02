import { describe, expect, test } from "bun:test";
import {
  buildParentInviteEmail,
  inviteLink,
} from "../../../supabase/functions/invite-parent/email";

const APP = "https://angliaeducate.co.uk";

describe("buildParentInviteEmail", () => {
  test("names the student in the subject and the opening", () => {
    const e = buildParentInviteEmail(
      { studentName: "Bea Jones", parentEmail: "mum@example.com", hasAccount: false },
      APP,
    );
    expect(e.subject).toBe("Bea Jones has invited you to Anglia Educate");
    expect(e.text).toContain("Bea Jones has invited you to follow their progress");
  });

  test("a parent with no account is sent to sign up with no code in the link", () => {
    const invite = { studentName: "Bea", parentEmail: "mum@example.com", hasAccount: false };
    const link = inviteLink(invite, APP);
    expect(link).toBe(`${APP}/auth?mode=signup&invited=1&redirect=%2Fparents`);
    const e = buildParentInviteEmail(invite, APP);
    expect(e.text).toContain("Make a parent account with this email address (mum@example.com)");
    expect(e.text).toContain(link);
    // Nothing that would link someone else who got the email by mistake.
    expect(e.text).not.toMatch(/invite=|ANG-/);
  });

  test("a parent with an account is sent to log in and accept", () => {
    const invite = { studentName: "Bea", parentEmail: "dad@example.com", hasAccount: true };
    expect(inviteLink(invite, APP)).toBe(`${APP}/parents`);
    const e = buildParentInviteEmail(invite, APP);
    expect(e.text).toContain("Log in with this email address (dad@example.com)");
    expect(e.html).toContain("See the invite");
  });

  test("a name is escaped in the HTML", () => {
    const e = buildParentInviteEmail(
      { studentName: `<b>Bea</b> & "Co"`, parentEmail: "p@example.com", hasAccount: true },
      APP,
    );
    expect(e.html).not.toContain("<b>Bea</b>");
    expect(e.html).toContain("&lt;b&gt;Bea&lt;/b&gt; &amp; &quot;Co&quot;");
  });

  test("an empty name reads as a student", () => {
    const e = buildParentInviteEmail(
      { studentName: "  ", parentEmail: "p@example.com", hasAccount: true },
      APP,
    );
    expect(e.subject).toBe("A student has invited you to Anglia Educate");
  });
});
