import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { hasValidAccessSession } from "@/lib/access-session.server";
import { isContactOptedOut } from "@/lib/sourced-records.server";
import { hasFreeOfferLanguage, isGenericEmail } from "@/lib/email-policy";
import { sendResendEmail } from "@/lib/resend.server";
import { recordEvent } from "@/lib/email-events.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const DraftActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("edit"),
    draftId: z.string().uuid(),
    subject: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(10000),
  }),
  z.object({ action: z.literal("reject"), draftId: z.string().uuid() }),
  z.object({ action: z.literal("send"), draftId: z.string().uuid() }),
]);

function isAuthorized(request: Request) {
  return hasValidAccessSession(request);
}

function emailHtml(body: string) {
  const escape = (text: string) =>
    text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!doctype html><html><body style="margin:0;padding:24px;font-family:Arial,sans-serif;color:#111;line-height:1.6">${body
    .split(/\n\n+/)
    .map((paragraph) => `<p>${escape(paragraph).replace(/\n/g, "<br/>")}</p>`)
    .join("")}</body></html>`;
}

async function loadReviewData() {
  const [draftsResult, runsResult] = await Promise.all([
    supabaseAdmin
      .from("autonomous_outreach_drafts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabaseAdmin
      .from("autonomous_sourcing_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(14),
  ]);
  if (draftsResult.error || runsResult.error) {
    throw new Error(draftsResult.error?.message ?? runsResult.error?.message);
  }

  const drafts = draftsResult.data ?? [];
  const companyIds = [...new Set(drafts.map((draft) => draft.company_id))];
  const contactIds = [...new Set(drafts.map((draft) => draft.contact_id))];
  const [companiesResult, contactsResult] = await Promise.all([
    companyIds.length
      ? supabaseAdmin
          .from("scouted_companies")
          .select("id,name,domain,website_url")
          .in("id", companyIds)
      : Promise.resolve({ data: [], error: null }),
    contactIds.length
      ? supabaseAdmin
          .from("sourced_contacts")
          .select("id,full_name,title,linkedin_url,do_not_contact,email_status")
          .in("id", contactIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (companiesResult.error || contactsResult.error) {
    throw new Error(companiesResult.error?.message ?? contactsResult.error?.message);
  }
  const companies = new Map((companiesResult.data ?? []).map((company) => [company.id, company]));
  const contacts = new Map((contactsResult.data ?? []).map((contact) => [contact.id, contact]));
  return {
    drafts: drafts.map((draft) => ({
      ...draft,
      company: companies.get(draft.company_id) ?? null,
      contact: contacts.get(draft.contact_id) ?? null,
    })),
    runs: runsResult.data ?? [],
  };
}

export const Route = createFileRoute("/api/autonomous")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAuthorized(request)) return new Response("Unauthorized", { status: 401 });
        try {
          return Response.json(
            {
              ...(await loadReviewData()),
              timezone: process.env.SOURCING_TIME_ZONE ?? "America/Los_Angeles",
            },
            {
              headers: { "Cache-Control": "no-store" },
            },
          );
        } catch (error) {
          console.error("[autonomous] failed to load review queue", (error as Error).message);
          return Response.json({ error: "Could not load sourcing results." }, { status: 500 });
        }
      },
      PATCH: async ({ request }) => {
        if (!isAuthorized(request)) return new Response("Unauthorized", { status: 401 });
        const parsed = DraftActionSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) {
          return Response.json({ error: "Invalid draft action." }, { status: 400 });
        }
        const action = parsed.data;
        const now = new Date().toISOString();

        if (action.action === "edit" || action.action === "reject") {
          const update =
            action.action === "edit"
              ? { subject: action.subject, body: action.body, updated_at: now }
              : { status: "rejected" as const, updated_at: now };
          const { data, error } = await supabaseAdmin
            .from("autonomous_outreach_drafts")
            .update(update)
            .eq("id", action.draftId)
            .eq("status", "draft")
            .select("id")
            .maybeSingle();
          if (error) {
            console.error("[autonomous] failed to update draft", error.message);
            return Response.json({ error: "Could not update this draft." }, { status: 500 });
          }
          if (!data)
            return Response.json({ error: "This draft is no longer editable." }, { status: 409 });
          return Response.json({ ok: true });
        }

        const { data: currentDraft, error: currentError } = await supabaseAdmin
          .from("autonomous_outreach_drafts")
          .select("status,created_at")
          .eq("id", action.draftId)
          .maybeSingle();
        if (currentError) {
          console.error("[autonomous] failed to read draft before sending", currentError.message);
          return Response.json({ error: "Could not load this draft." }, { status: 500 });
        }
        if (!currentDraft) return Response.json({ error: "Draft not found." }, { status: 404 });
        if (
          currentDraft.status === "send_failed" &&
          Date.now() - Date.parse(currentDraft.created_at) > 23 * 60 * 60 * 1000
        ) {
          return Response.json(
            {
              error:
                "This send failed more than 23 hours ago; review the delivery record before retrying.",
            },
            { status: 409 },
          );
        }

        const { data: draft, error: claimError } = await supabaseAdmin
          .from("autonomous_outreach_drafts")
          .update({ status: "sending", approved_at: now, last_error: null, updated_at: now })
          .eq("id", action.draftId)
          .in("status", ["draft", "send_failed"])
          .select("id,contact_id,recipient_email,subject,body,created_at")
          .maybeSingle();
        if (claimError) {
          console.error("[autonomous] failed to claim draft for sending", claimError.message);
          return Response.json(
            { error: "Could not prepare this draft for sending." },
            { status: 500 },
          );
        }
        if (!draft)
          return Response.json(
            { error: "This draft was already sent or is being sent." },
            { status: 409 },
          );

        try {
          if (isGenericEmail(draft.recipient_email)) {
            throw new Error("Sending to a generic or role-based inbox is not allowed.");
          }
          if (hasFreeOfferLanguage(`${draft.subject}\n${draft.body}`)) {
            throw new Error("Hiring outreach must not include free offers.");
          }
          const { data: contact, error: contactError } = await supabaseAdmin
            .from("sourced_contacts")
            .select("email,email_status,do_not_contact")
            .eq("id", draft.contact_id)
            .maybeSingle();
          if (contactError)
            throw new Error(`Could not check contact eligibility: ${contactError.message}`);
          if (
            !contact ||
            contact.do_not_contact ||
            contact.email_status !== "valid" ||
            contact.email?.toLowerCase() !== draft.recipient_email.toLowerCase()
          ) {
            throw new Error("This contact is no longer eligible for outreach.");
          }
          if (await isContactOptedOut(draft.recipient_email)) {
            throw new Error("This contact has opted out of outreach.");
          }

          const ccEnabled = !["false", "0", "no", "off"].includes(
            (process.env.CC_NUEL_ENABLED ?? "true").trim().toLowerCase(),
          );
          const cc = ccEnabled ? ["nuel@vaultio.tech"] : [];
          const resendId = await sendResendEmail(
            {
              from: "Emmanuel Nwachinemelu <nuel@nf.vaultio.site>",
              to: [draft.recipient_email],
              ...(cc.length ? { cc } : {}),
              reply_to: "nuel@vaultio.tech",
              subject: draft.subject,
              text: draft.body,
              html: emailHtml(draft.body),
            },
            `autonomous-draft-${draft.id}`,
          );
          const sentAt = new Date().toISOString();
          const { error: saveError } = await supabaseAdmin
            .from("autonomous_outreach_drafts")
            .update({ status: "sent", resend_id: resendId, sent_at: sentAt, updated_at: sentAt })
            .eq("id", draft.id)
            .eq("status", "sending");
          if (saveError) {
            console.error(
              "[autonomous] email sent but draft status update failed",
              saveError.message,
            );
            return Response.json(
              {
                error:
                  "The email provider accepted the message, but its status could not be saved. Do not retry this draft.",
              },
              { status: 502 },
            );
          }
          try {
            await recordEvent({
              type: "email.sent",
              email: draft.recipient_email,
              subject: draft.subject,
              resendId,
              at: Date.now(),
            });
          } catch (eventError) {
            console.error(
              "[autonomous] sent email delivery event could not be saved",
              (eventError as Error).message,
            );
          }
          return Response.json({ ok: true, resendId });
        } catch (error) {
          const message = (error as Error).message;
          const { error: saveError } = await supabaseAdmin
            .from("autonomous_outreach_drafts")
            .update({
              status: "send_failed",
              last_error: message.slice(0, 1000),
              updated_at: new Date().toISOString(),
            })
            .eq("id", draft.id)
            .eq("status", "sending");
          if (saveError) {
            console.error("[autonomous] failed to save email send error", saveError.message);
          }
          return Response.json({ error: message }, { status: 502 });
        }
      },
    },
  },
});
