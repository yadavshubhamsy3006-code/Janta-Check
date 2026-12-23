-- Janta Check Migration 003: Collective Civic Campaigns & Government Grievance Dispatch Packets
-- Safe idempotent migration

CREATE TABLE IF NOT EXISTS public.civic_campaigns (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  target_authority TEXT NOT NULL CHECK (target_authority IN ('CPGRAMS', 'Swachhata MoHUA', 'State Municipal Portal')),
  portal_url TEXT NOT NULL,
  category TEXT NOT NULL,
  locality TEXT NOT NULL,
  report_id TEXT REFERENCES public.civic_reports(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  petition_letter TEXT NOT NULL,
  creator_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  creator_name TEXT NOT NULL,
  supporter_ids UUID[] NOT NULL DEFAULT '{}',
  support_count INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'Open for Signatures' CHECK (status IN ('Open for Signatures', 'Ready for Official Filing')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_civic_campaigns_locality ON public.civic_campaigns(locality);
CREATE INDEX IF NOT EXISTS idx_civic_campaigns_report ON public.civic_campaigns(report_id);

ALTER TABLE public.civic_campaigns ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'civic_campaigns' AND policyname = 'Public read campaigns'
  ) THEN
    CREATE POLICY "Public read campaigns" ON public.civic_campaigns FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'civic_campaigns' AND policyname = 'Authenticated create campaigns'
  ) THEN
    CREATE POLICY "Authenticated create campaigns" ON public.civic_campaigns FOR INSERT TO authenticated WITH CHECK (auth.uid() = creator_id);
  END IF;
END $$;
