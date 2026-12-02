CREATE TABLE public.autonomous_sourcing_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_date date NOT NULL UNIQUE,
  timezone text NOT NULL DEFAULT 'America/Los_Angeles',
  status text NOT NULL DEFAULT 'running'
    CHECK (status IN ('running', 'completed', 'partial', 'failed')),
  companies_discovered integer NOT NULL DEFAULT 0 CHECK (companies_discovered >= 0),
  companies_qualified integer NOT NULL DEFAULT 0 CHECK (companies_qualified >= 0),
  drafts_created integer NOT NULL DEFAULT 0 CHECK (drafts_created >= 0),
  error_summary text,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX autonomous_sourcing_runs_started_idx
  ON public.autonomous_sourcing_runs (started_at DESC);

CREATE TABLE public.autonomous_outreach_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES public.autonomous_sourcing_runs(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.scouted_companies(id) ON DELETE CASCADE,
  contact_id uuid NOT NULL REFERENCES public.sourced_contacts(id) ON DELETE CASCADE,
  recipient_email text NOT NULL,
  subject text NOT NULL CHECK (length(subject) BETWEEN 1 AND 200),
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 10000),
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'sending', 'sent', 'send_failed', 'rejected')),
  resend_id text,
  approved_at timestamptz,
  sent_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (run_id, contact_id),
  CHECK (recipient_email = lower(recipient_email)),
  CHECK (
    (status = 'sent' AND resend_id IS NOT NULL AND sent_at IS NOT NULL AND approved_at IS NOT NULL)
    OR status <> 'sent'
  )
);

CREATE INDEX autonomous_outreach_drafts_status_created_idx
  ON public.autonomous_outreach_drafts (status, created_at DESC);
CREATE INDEX autonomous_outreach_drafts_run_idx
  ON public.autonomous_outreach_drafts (run_id, created_at DESC);
CREATE UNIQUE INDEX autonomous_outreach_drafts_resend_id_uidx
  ON public.autonomous_outreach_drafts (resend_id)
  WHERE resend_id IS NOT NULL;

ALTER TABLE public.autonomous_sourcing_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.autonomous_outreach_drafts ENABLE ROW LEVEL SECURITY;

GRANT ALL ON public.autonomous_sourcing_runs TO service_role;
GRANT ALL ON public.autonomous_outreach_drafts TO service_role;

CREATE POLICY "Trusted backend can manage autonomous sourcing runs"
  ON public.autonomous_sourcing_runs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Trusted backend can manage autonomous outreach drafts"
  ON public.autonomous_outreach_drafts
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
