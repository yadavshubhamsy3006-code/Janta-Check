import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  Landmark,
  Megaphone,
  PlusCircle,
  Send,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import { CATEGORY_LABELS, GOVERNMENT_PORTALS } from '../lib/civicLogic';
import { useAuth } from '../context/AuthContext';
import type {
  CivicCampaign,
  CivicReport,
  GovernmentPortalTarget,
  IssueCategory,
} from '../types/civic';

interface GovCampaignBoxProps {
  defaultLocality?: string;
  defaultReport?: CivicReport;
  compact?: boolean;
}

export function GovCampaignBox({
  defaultLocality = '',
  defaultReport,
  compact = false,
}: GovCampaignBoxProps) {
  const { user, refreshUser } = useAuth();
  const [campaigns, setCampaigns] = useState<CivicCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showComposer, setShowComposer] = useState(Boolean(defaultReport));
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedLetterId, setExpandedLetterId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState(
    defaultReport ? `Escalate: ${defaultReport.title}` : ''
  );
  const [targetAuthority, setTargetAuthority] = useState<GovernmentPortalTarget>(
    defaultReport?.category === 'garbage' || defaultReport?.category === 'drainage'
      ? 'Swachhata MoHUA'
      : 'CPGRAMS'
  );
  const [category, setCategory] = useState<IssueCategory>(defaultReport?.category || 'pothole');
  const [locality, setLocality] = useState(
    defaultReport?.locality || defaultLocality || 'Indiranagar Demo Sector'
  );
  const [reportId, setReportId] = useState(defaultReport?.id || '');
  const [description, setDescription] = useState(
    defaultReport
      ? `Formal escalation requested for unresolved ${CATEGORY_LABELS[defaultReport.category]} at ${defaultReport.locality}. ${defaultReport.description}`
      : ''
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.getCampaigns(
          defaultReport ? { reportId: defaultReport.id } : {}
        );
        if (mounted) {
          setCampaigns(res.campaigns);
        }
      } catch {
        // Ignore transient failure
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [defaultReport]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const res = await api.createCampaign({
        title,
        target_authority: targetAuthority,
        category,
        locality,
        report_id: reportId.trim() || undefined,
        description,
      });
      setCampaigns((prev) => [res.campaign, ...prev]);
      setTitle('');
      setDescription('');
      setReportId('');
      setShowComposer(false);
      setExpandedLetterId(res.campaign.id);
      setNotice(
        `Campaign ${res.campaign.id} created (+10 Civic Points). Copy the formatted grievance packet below and submit directly on ${res.campaign.target_authority}.`
      );
      await refreshUser();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create campaign.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSign = async (campaignId: string) => {
    setError('');
    setNotice('');
    try {
      const res = await api.signCampaign(campaignId);
      setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? res.campaign : c)));
      if (res.signed) {
        setNotice('Signature added to civic escalation campaign (+5 Civic Points).');
        await refreshUser();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sign in to support civic campaigns.');
    }
  };

  const handleCopyPacket = async (campaign: CivicCampaign) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(campaign.petition_letter);
        setCopiedId(campaign.id);
        setTimeout(() => setCopiedId((curr) => (curr === campaign.id ? null : curr)), 2500);
      }
    } catch {
      setExpandedLetterId(campaign.id);
    }
  };

  return (
    <div
      id="gov-campaign-box"
      className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#14213D] text-white flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5 text-[#38BDF8]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#14213D]">
                Civic Campaign &amp; Government Grievance Box
              </h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                Official Portal Forwarding
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Start or sign a neighborhood grievance campaign, generate an official submission packet, and forward it directly to government civic portals.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => setShowComposer((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#14213D] hover:bg-[#1e3159] text-white transition-colors whitespace-nowrap"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{showComposer ? 'Close Campaign Form' : 'Launch Govt Campaign'}</span>
            </button>
          ) : (
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#10B981] hover:bg-[#059669] text-white transition-colors whitespace-nowrap"
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>Create Account to Launch Campaign</span>
            </Link>
          )}
        </div>
      </div>

      {/* Quick Official Government Portals Bar */}
      <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 min-w-0">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#14213D]">CPGRAMS (Govt. of India)</p>
            <p className="text-[11px] text-slate-500 truncate">
              Roads, streetlights, water supply &amp; public infrastructure grievances
            </p>
          </div>
          <a
            href="https://pgportal.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-[#14213D] hover:border-[#14213D] whitespace-nowrap shrink-0"
          >
            <span>Open pgportal.gov.in</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 min-w-0 sm:border-l sm:border-slate-200 sm:pl-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#14213D]">Swachhata (MoHUA Portal)</p>
            <p className="text-[11px] text-slate-500 truncate">
              Solid waste, overflowing bins, sanitation &amp; drainage complaints
            </p>
          </div>
          <a
            href="https://swachhata.mohua.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-[#14213D] hover:border-[#14213D] whitespace-nowrap shrink-0"
          >
            <span>Open Swachhata</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {notice}
        </div>
      )}

      {/* Composer Form */}
      {showComposer && user && (
        <form
          onSubmit={handleCreate}
          className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#14213D]">
              Compose Civic Campaign &amp; Government Grievance Packet
            </h3>
            <span className="text-[11px] text-slate-500">+10 Civic Points on launch</span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="cmp-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Campaign / Grievance Subject
              </label>
              <input
                id="cmp-title"
                type="text"
                required
                minLength={5}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Fix damaged stormwater drain near 12th Main"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>

            <div>
              <label htmlFor="cmp-portal" className="block text-xs font-semibold text-slate-700 mb-1">
                Target Government Portal
              </label>
              <select
                id="cmp-portal"
                value={targetAuthority}
                onChange={(e) => setTargetAuthority(e.target.value as GovernmentPortalTarget)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              >
                {(Object.keys(GOVERNMENT_PORTALS) as GovernmentPortalTarget[]).map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cmp-category" className="block text-xs font-semibold text-slate-700 mb-1">
                Issue Category
              </label>
              <select
                id="cmp-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as IssueCategory)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              >
                {(Object.keys(CATEGORY_LABELS) as IssueCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cmp-locality" className="block text-xs font-semibold text-slate-700 mb-1">
                Area / Ward / Locality
              </label>
              <input
                id="cmp-locality"
                type="text"
                required
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>

            <div>
              <label htmlFor="cmp-report-id" className="block text-xs font-semibold text-slate-700 mb-1">
                Linked Report ID (optional)
              </label>
              <input
                id="cmp-report-id"
                type="text"
                value={reportId}
                onChange={(e) => setReportId(e.target.value)}
                placeholder="e.g., JC-DEMO-101"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cmp-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Grievance Summary &amp; Action Requested from Authorities
            </label>
            <textarea
              id="cmp-desc"
              rows={3}
              required
              minLength={15}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain the civic issue, public safety impact, and exact municipal action requested..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500">
              Creates a shareable Janta Check petition &amp; official submission packet ready to paste into {targetAuthority}.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#10B981] hover:bg-[#059669] disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Creating Campaign...' : 'Publish & Prepare Govt Packet'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Active Campaigns List */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl space-y-2">
          <p className="text-sm font-semibold text-[#14213D]">No active campaigns linked yet.</p>
          <p className="text-xs text-slate-500">
            Launch a civic grievance campaign above to rally citizen signatures and prepare an official government submission packet.
          </p>
        </div>
      ) : (
        <div className={compact ? 'space-y-4' : 'grid md:grid-cols-2 gap-5'}>
          {campaigns.map((cmp) => {
            const signed = user ? cmp.supporter_ids.includes(user.id) : false;
            const copied = copiedId === cmp.id;
            const expanded = expandedLetterId === cmp.id;
            const progressPct = Math.min(100, Math.round((cmp.support_count / 5) * 100));

            return (
              <div
                key={cmp.id}
                className="border border-slate-200 rounded-xl p-5 space-y-3.5 flex flex-col justify-between bg-white"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-500">
                      {cmp.id} · {cmp.target_authority}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                        cmp.status === 'Ready for Official Filing'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-sky-50 text-sky-700 border-sky-200'
                      }`}
                    >
                      {cmp.status}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-[#14213D] leading-snug">
                    {cmp.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {CATEGORY_LABELS[cmp.category]} · {cmp.locality}
                    {cmp.report_id ? ` · Linked: ${cmp.report_id}` : ''}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">{cmp.description}</p>

                  {/* Signature Progress Bar */}
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#14213D] inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#10B981]" />
                        <span className="tabular-nums">{cmp.support_count} citizen signatures</span>
                      </span>
                      <span className="text-slate-500 tabular-nums">Target: 5+ for escalation</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#10B981] transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Actions: Sign, Copy Official Packet, Open Govt Portal */}
                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSign(cmp.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                        signed
                          ? 'bg-[#14213D] text-white border-[#14213D]'
                          : 'bg-white text-[#14213D] border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <Megaphone className="w-3.5 h-3.5" />
                      <span>{signed ? `Signed (${cmp.support_count})` : `Sign Campaign (${cmp.support_count})`}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyPacket(cmp)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#10B981]" />
                          <span className="text-[#10B981]">Copied Packet!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Govt Grievance Packet</span>
                        </>
                      )}
                    </button>

                    <a
                      href={cmp.portal_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#10B981] hover:bg-[#059669] text-white whitespace-nowrap"
                    >
                      <span>Send on {cmp.target_authority}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setExpandedLetterId(expanded ? null : cmp.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#14213D]"
                    >
                      <FileText className="w-3 h-3" />
                      <span>{expanded ? 'Hide formatted grievance text' : 'Preview formatted grievance letter'}</span>
                    </button>

                    {expanded && (
                      <pre className="mt-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                        {cmp.petition_letter}
                      </pre>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
