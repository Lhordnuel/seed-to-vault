import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Check, Clock3, Mail, RefreshCw, Send, X } from "lucide-react";
import { ThreadSidebar } from "@/components/thread-sidebar";
import { WorkspaceMobileNav } from "@/components/workspace-mobile-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Evidence = { source: string; url: string; summary: string };
type Draft = {
  id: string;
  recipient_email: string;
  subject: string;
  body: string;
  evidence: Evidence[];
  status: "draft" | "sending" | "sent" | "send_failed" | "rejected";
  last_error: string | null;
  created_at: string;
  company: { name: string; domain: string; website_url: string | null } | null;
  contact: {
    full_name: string;
    title: string | null;
    linkedin_url: string | null;
    do_not_contact: boolean;
    email_status: string;
  } | null;
};
type Run = {
  id: string;
  run_date: string;
  timezone: string;
  status: string;
  companies_discovered: number;
  companies_qualified: number;
  drafts_created: number;
  error_summary: string | null;
  started_at: string;
  completed_at: string | null;
};

export const Route = createFileRoute("/drafts")({
  head: () => ({
    meta: [
      { title: "Outreach drafts - Recruiter Scout" },
      { name: "description", content: "Review and approve saved recruitment outreach drafts." },
    ],
  }),
  component: DraftsPage,
});

function DraftsPage() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [timeZone, setTimeZone] = useState("America/Los_Angeles");
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/autonomous", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(
          response.status === 401
            ? "Your session expired. Refresh the page and unlock the app again."
            : "Could not load sourcing results.",
        );
      }
      const result = (await response.json()) as {
        drafts: Draft[];
        runs: Run[];
        timezone: string;
      };
      setDrafts(result.drafts);
      setRuns(result.runs);
      setTimeZone(result.timezone);
    } catch (loadError) {
      setError((loadError as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const performAction = async (
    draft: Draft,
    action: "edit" | "send" | "reject",
    changes?: { subject: string; body: string },
  ) => {
    if (action === "send" && !window.confirm(`Send this email to ${draft.recipient_email} now?`)) {
      return;
    }
    setPendingId(draft.id);
    setError(null);
    try {
      const response = await fetch("/api/autonomous", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          draftId: draft.id,
          ...(changes ?? {}),
        }),
      });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not update this draft.");
      await load();
    } catch (actionError) {
      setError((actionError as Error).message);
    } finally {
      setPendingId(null);
    }
  };

  const pendingDrafts = drafts.filter(
    (draft) => draft.status === "draft" || draft.status === "send_failed",
  );

  return (
    <div className="flex h-[100dvh] min-h-0 w-full overflow-hidden bg-muted/30">
      <div className="hidden shrink-0 md:block">
        <ThreadSidebar />
      </div>
      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain">
        <WorkspaceMobileNav />
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-12">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Workspace / Automation</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Outreach drafts
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                Each note is written from research, not a template or free-offer pitch. Review the
                evidence, edit the wording, and approve each email yourself. Nothing sends
                automatically.
              </p>
            </div>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>

          <section className="mt-8 rounded-xl border bg-card shadow-sm">
            <div className="flex items-center justify-between border-b px-4 py-4 sm:px-5">
              <div>
                <h2 className="font-semibold">Recent morning runs</h2>
                <p className="mt-1 text-xs text-muted-foreground">Daily at 9:00 AM {timeZone}</p>
              </div>
              <Clock3 className="h-4 w-4 text-muted-foreground" />
            </div>
            {runs.length ? (
              <div className="divide-y">
                {runs.map((run) => (
                  <div
                    key={run.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5"
                  >
                    <div>
                      <p className="font-medium">
                        {new Date(`${run.run_date}T12:00:00`).toLocaleDateString()}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {run.companies_discovered} found · {run.companies_qualified} qualified ·{" "}
                        {run.drafts_created} drafts
                      </p>
                      {run.error_summary ? (
                        <p className="mt-1 whitespace-pre-wrap text-xs text-destructive">
                          {run.error_summary}
                        </p>
                      ) : null}
                    </div>
                    <span className="rounded-full border px-2.5 py-1 text-xs capitalize">
                      {run.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="px-4 py-8 text-sm leading-6 text-muted-foreground sm:px-5">
                {loading
                  ? "Loading recent runs…"
                  : "No scheduled runs yet. Results will appear after the next morning run."}
              </p>
            )}
          </section>

          <section className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">Review queue</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {pendingDrafts.length} draft{pendingDrafts.length === 1 ? "" : "s"} awaiting
                  review
                </p>
              </div>
              <Mail className="h-5 w-5 text-muted-foreground" />
            </div>

            {error ? (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{error}</p>
              </div>
            ) : null}

            {loading ? (
              <div className="rounded-xl border bg-card px-4 py-12 text-center text-sm text-muted-foreground sm:px-5">
                Loading saved drafts…
              </div>
            ) : drafts.length === 0 ? (
              <div className="rounded-xl border bg-card px-4 py-12 text-center sm:px-5">
                <Mail className="mx-auto h-8 w-8 text-muted-foreground/50" />
                <h3 className="mt-3 font-medium">No drafts yet</h3>
                <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                  Qualified contacts with verified work emails and supported research will appear
                  here after a scheduled run.
                </p>
                <Button asChild variant="outline" className="mt-4">
                  <Link to="/">Open scouting chat</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {drafts.map((draft) => (
                  <DraftCard
                    key={draft.id}
                    draft={draft}
                    busy={pendingId === draft.id}
                    onAction={performAction}
                  />
                ))}
              </div>
            )}
          </section>
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            Drafts use public research. Confirm the facts and recipient are appropriate before
            sending.
          </p>
        </div>
      </main>
    </div>
  );
}

function DraftCard({
  draft,
  busy,
  onAction,
}: {
  draft: Draft;
  busy: boolean;
  onAction: (
    draft: Draft,
    action: "edit" | "send" | "reject",
    changes?: { subject: string; body: string },
  ) => Promise<void>;
}) {
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const editable = draft.status === "draft";
  const changed = subject !== draft.subject || body !== draft.body;
  const evidence = Array.isArray(draft.evidence) ? draft.evidence : [];

  return (
    <article className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b px-4 py-4 sm:flex-row sm:items-start sm:px-5">
        <div className="min-w-0">
          <h3 className="break-words font-semibold">
            {draft.contact?.full_name ?? "Unknown contact"}
          </h3>
          <p className="mt-1 break-words text-sm text-muted-foreground">
            {draft.contact?.title ? `${draft.contact.title} · ` : ""}
            {draft.company?.name ?? "Unknown company"}
          </p>
          <p className="mt-1 break-all text-sm text-muted-foreground">{draft.recipient_email}</p>
          {draft.company?.domain ? (
            <a
              className="mt-1 inline-block break-all text-xs text-primary hover:underline"
              href={`https://${draft.company.domain}`}
              target="_blank"
              rel="noreferrer"
            >
              {draft.company.domain}
            </a>
          ) : null}
        </div>
        <span className="w-fit shrink-0 rounded-full border px-2.5 py-1 text-xs capitalize">
          {draft.status.replace("_", " ")}
        </span>
      </div>

      <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">
        {draft.last_error ? (
          <p className="rounded-md bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {draft.last_error}
          </p>
        ) : null}
        <label className="block space-y-1.5 text-sm font-medium">
          Subject
          <Input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            maxLength={60}
            disabled={!editable || busy}
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Message
          <Textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={8}
            maxLength={10000}
            className="min-h-48 resize-y text-sm leading-6"
            disabled={!editable || busy}
          />
        </label>
        {evidence.length ? (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Research evidence
            </p>
            <ul className="mt-2 space-y-1.5">
              {evidence.map((item, index) => (
                <li key={`${item.url}-${index}`} className="text-sm">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="break-words text-primary underline underline-offset-2"
                  >
                    {item.source}: {item.summary}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:flex-wrap">
          {editable ? (
            <>
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                disabled={busy || !changed}
                onClick={() => void onAction(draft, "edit", { subject, body })}
              >
                <Check className="mr-2 h-4 w-4" />
                {busy ? "Saving…" : "Save edits"}
              </Button>
              <Button
                className="w-full sm:w-auto"
                disabled={
                  busy ||
                  changed ||
                  draft.contact?.do_not_contact ||
                  draft.contact?.email_status !== "valid"
                }
                onClick={() => void onAction(draft, "send")}
              >
                <Send className="mr-2 h-4 w-4" />
                {busy ? "Sending…" : "Review & send"}
              </Button>
              <Button
                variant="ghost"
                className="w-full sm:w-auto"
                disabled={busy}
                onClick={() => void onAction(draft, "reject")}
              >
                <X className="mr-2 h-4 w-4" />
                Reject
              </Button>
            </>
          ) : draft.status === "send_failed" ? (
            <Button
              className="w-full sm:w-auto"
              disabled={
                busy || draft.contact?.do_not_contact || draft.contact?.email_status !== "valid"
              }
              onClick={() => void onAction(draft, "send")}
            >
              <Send className="mr-2 h-4 w-4" />
              {busy ? "Retrying…" : "Retry send"}
            </Button>
          ) : null}
          {draft.contact?.linkedin_url ? (
            <Button asChild variant="ghost" className="w-full sm:w-auto">
              <a href={draft.contact.linkedin_url} target="_blank" rel="noreferrer">
                Contact profile
              </a>
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
