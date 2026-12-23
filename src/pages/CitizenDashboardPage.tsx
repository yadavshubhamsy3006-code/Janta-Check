import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  FilePlus2,
  MapPin,
  ShieldAlert,
  ThumbsUp,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import {
  EscalationIndicator,
  PriorityIndicator,
  PriorityLegendBar,
  ResilientImage,
  StatusIndicator,
} from '../components/CivicBadges';
import { GovCampaignBox } from '../components/GovCampaignBox';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { api } from '../lib/api';
import { BADGE_DEFINITIONS, getPriorityVisualTier } from '../lib/civicLogic';
import type { CivicReport } from '../types/civic';

type ActivityTab = 'posted' | 'upvoted';
type PriorityTierFilter = 'all' | 'high' | 'mid' | 'low';

export function CitizenDashboardPage() {
  const { user, refreshUser } = useAuth();
  const { t } = useI18n();

  const [myReports, setMyReports] = useState<CivicReport[]>([]);
  const [upvotedReports, setUpvotedReports] = useState<CivicReport[]>([]);
  const [allReports, setAllReports] = useState<CivicReport[]>([]);
  const [loading, setLoading] = useState(true);

  const [activityTab, setActivityTab] = useState<ActivityTab>('posted');
  const [selectedArea, setSelectedArea] = useState<string>(user?.locality || 'ALL');
  const [priorityFilter, setPriorityFilter] = useState<PriorityTierFilter>('all');

  useEffect(() => {
    if (user?.locality) {
      setSelectedArea(user.locality);
    }
  }, [user?.locality]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await refreshUser();
        const [mine, upvoted, cityWide] = await Promise.all([
          api.getReports({ userId: user?.id, limit: 50 }),
          api.getReports({ upvotedBy: user?.id, limit: 50 }),
          api.getReports({ limit: 50 }),
        ]);
        if (mounted) {
          setMyReports(mine.reports);
          setUpvotedReports(upvoted.reports);
          setAllReports(cityWide.reports);
        }
      } catch {
        // Handled gracefully
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [user?.id, refreshUser]);

  const handleUpvote = async (e: React.MouseEvent, reportId: string) => {
    e.preventDefault();
    try {
      const res = await api.toggleVote(reportId);
      const updated = res.report;
      setAllReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
      setMyReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
      setUpvotedReports((prev) => {
        if (res.voted) {
          const exists = prev.some((r) => r.id === reportId);
          return exists
            ? prev.map((r) => (r.id === reportId ? updated : r))
            : [updated, ...prev];
        }
        return prev.filter((r) => r.id !== reportId);
      });
      await refreshUser();
    } catch {
      // Ignore transient vote failure
    }
  };

  const totalSubmitted = myReports.length;
  const totalUpvotedByMe = upvotedReports.length;
  const inProgressCount = myReports.filter(
    (r) => r.status === 'Acknowledged' || r.status === 'In Progress'
  ).length;
  const resolvedCount = myReports.filter(
    (r) => r.status === 'Resolved - Awaiting Verification' || r.status === 'Closed'
  ).length;

  const availableLocalities = Array.from(
    new Set(
      [user?.locality, ...allReports.map((r) => r.locality)].filter(
        (loc): loc is string => Boolean(loc && loc.trim())
      )
    )
  );

  const areaFilteredReports =
    selectedArea === 'ALL'
      ? allReports
      : allReports.filter((r) =>
          r.locality.toLowerCase().includes(selectedArea.toLowerCase())
        );

  const redArea = areaFilteredReports.filter(
    (r) => getPriorityVisualTier(r.priority_label).tier === 'high'
  );
  const yellowArea = areaFilteredReports.filter(
    (r) => getPriorityVisualTier(r.priority_label).tier === 'mid'
  );
  const greenArea = areaFilteredReports.filter(
    (r) => getPriorityVisualTier(r.priority_label).tier === 'low'
  );

  const displayedAreaReports =
    priorityFilter === 'all'
      ? areaFilteredReports
      : areaFilteredReports.filter(
          (r) => getPriorityVisualTier(r.priority_label).tier === priorityFilter
        );

  const activeList = activityTab === 'posted' ? myReports : upvotedReports;

  return (
    <DashboardLayout
      title={`Welcome, ${user?.full_name || 'Citizen'}`}
      subtitle={`${user?.locality || 'Central Ward'} · Personal Civic Activity & Area Priority Monitor`}
    >
      <div className="space-y-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Problems Reported</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#14213D] tabular-nums">
              {loading ? '—' : totalSubmitted}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActivityTab('upvoted')}
            className="bg-white border border-slate-200 hover:border-[#38BDF8] rounded-xl p-4 text-left transition-colors"
          >
            <p className="text-xs text-slate-500">Problems You Upvoted</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#14213D] tabular-nums flex items-center gap-1.5">
              <ThumbsUp className="w-4 h-4 text-[#38BDF8]" />
              <span>{loading ? '—' : totalUpvotedByMe}</span>
            </p>
          </button>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Issues in Area</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-red-600 tabular-nums">
              {loading ? '—' : areaFilteredReports.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">In Progress</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-sky-600 tabular-nums">
              {loading ? '—' : inProgressCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Resolved</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#10B981] tabular-nums">
              {loading ? '—' : resolvedCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Civic Points</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#10B981] tabular-nums">
              {user?.civic_points ?? 0}
            </p>
          </div>
        </div>

        {/* Personal Activity (Posted Issues + Upvoted Problems) & Civic Badges */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-100 border border-slate-200 w-fit max-w-full">
                <button
                  type="button"
                  onClick={() => setActivityTab('posted')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    activityTab === 'posted'
                      ? 'bg-white text-[#14213D] shadow-sm'
                      : 'text-slate-600 hover:text-[#14213D]'
                  }`}
                >
                  My Posted Issues ({totalSubmitted})
                </button>
                <button
                  type="button"
                  onClick={() => setActivityTab('upvoted')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    activityTab === 'upvoted'
                      ? 'bg-white text-[#14213D] shadow-sm'
                      : 'text-slate-600 hover:text-[#14213D]'
                  }`}
                >
                  Problems I Upvoted ({totalUpvotedByMe})
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to="/my-reports"
                  className="text-xs font-semibold text-[#14213D] hover:text-[#10B981] whitespace-nowrap"
                >
                  View All
                </Link>
                <Link
                  to="/report"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#14213D] hover:bg-[#1e3159] whitespace-nowrap"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>Report New Issue</span>
                </Link>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-20 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : activeList.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl space-y-3">
                <p className="text-sm font-medium text-slate-700">
                  {activityTab === 'posted'
                    ? 'You have not posted any civic issues yet.'
                    : 'You have not upvoted any civic problems yet.'}
                </p>
                <p className="text-xs text-slate-500">
                  {activityTab === 'posted'
                    ? 'Click or upload a photograph to auto-detect the problem and earn +20 Civic Points.'
                    : 'Upvote urgent issues in your area below or on the Explore page (+5 Civic Points each).'}
                </p>
                <Link
                  to={activityTab === 'posted' ? '/report' : '/explore'}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#10B981]"
                >
                  <span>
                    {activityTab === 'posted' ? 'Submit First Report' : 'Browse Issues to Upvote'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {activeList.slice(0, 6).map((r) => {
                  const upvoted = user ? r.upvoter_ids.includes(user.id) : false;
                  return (
                    <Link
                      key={r.id}
                      to={`/report/${r.id}`}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 hover:bg-slate-50/80 px-2 rounded-lg transition-colors min-w-0"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <ResilientImage
                          src={r.image_url}
                          alt={r.title}
                          className="w-16 h-12 rounded-lg object-cover shrink-0 border border-slate-200"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#14213D] truncate">{r.title}</p>
                          <p className="text-xs text-slate-500 truncate">
                            <span className="font-mono">{r.id}</span> · {t.categories[r.category]} ·{' '}
                            {r.locality} · {new Date(r.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="sm:text-right shrink-0 space-y-1 flex sm:block items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center sm:justify-end gap-2">
                          <StatusIndicator status={r.status} />
                          <button
                            type="button"
                            onClick={(e) => handleUpvote(e, r.id)}
                            aria-label={`Toggle upvote for ${r.title}`}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${
                              upvoted
                                ? 'bg-[#14213D] text-white border-[#14213D]'
                                : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            <ThumbsUp className="w-3 h-3" />
                            <span className="tabular-nums">{r.upvote_count}</span>
                          </button>
                        </div>
                        <div className="flex items-center sm:justify-end gap-2">
                          <EscalationIndicator escalation={r.escalation} />
                          <PriorityIndicator label={r.priority_label} score={r.priority_score} />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#14213D]">Civic Achievements</h2>
              <Award className="w-5 h-5 text-[#10B981]" />
            </div>
            <div className="space-y-3">
              {BADGE_DEFINITIONS.map((badge) => {
                const unlocked = (user?.badges || []).includes(badge.name);
                return (
                  <div
                    key={badge.slug}
                    className={`p-3 rounded-lg border ${
                      unlocked
                        ? 'bg-emerald-50/60 border-emerald-200'
                        : 'bg-slate-50 border-slate-200 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#14213D]">{badge.name}</p>
                      <span className="text-xs font-mono tabular-nums text-slate-600">
                        {unlocked ? 'Earned' : `${badge.threshold_points} pts`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{badge.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Area Priority Board: Red (High), Yellow (Mid), Green (Low) */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-lg font-bold text-[#14213D]">
                  Problems in Your Area — Priority Color Board
                </h2>
                <p className="text-xs text-slate-500">
                  Color-coded by severity, community support, duplicates, and waiting time so urgent hazards stand out immediately.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50">
                <MapPin className="w-3.5 h-3.5 text-[#10B981]" />
                <select
                  aria-label="Filter problems by area"
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  className="text-xs font-semibold text-[#14213D] bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="ALL">All City Areas ({allReports.length})</option>
                  {availableLocalities.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc === user?.locality ? `My Area: ${loc}` : loc}
                    </option>
                  ))}
                </select>
              </div>
              <Link
                to="/explore"
                className="text-xs font-semibold text-[#14213D] hover:text-[#10B981] whitespace-nowrap px-2"
              >
                Explore All →
              </Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <PriorityLegendBar />

            <div className="inline-flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setPriorityFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  priorityFilter === 'all'
                    ? 'bg-white text-[#14213D] shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                All ({areaFilteredReports.length})
              </button>
              <button
                type="button"
                onClick={() => setPriorityFilter('high')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  priorityFilter === 'high'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-red-700 hover:bg-red-50'
                }`}
              >
                Red · High ({redArea.length})
              </button>
              <button
                type="button"
                onClick={() => setPriorityFilter('mid')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  priorityFilter === 'mid'
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'text-amber-800 hover:bg-amber-50'
                }`}
              >
                Yellow · Mid ({yellowArea.length})
              </button>
              <button
                type="button"
                onClick={() => setPriorityFilter('low')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  priorityFilter === 'low'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                Green · Low ({greenArea.length})
              </button>
            </div>
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-36 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : displayedAreaReports.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">
                No issues logged in {selectedArea === 'ALL' ? 'the city' : selectedArea} for this priority tier yet.
              </p>
              {selectedArea !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedArea('ALL');
                    setPriorityFilter('all');
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#14213D] text-white"
                >
                  Show All City Areas ({allReports.length})
                </button>
              )}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedAreaReports.map((r) => {
                const upvoted = user ? r.upvoter_ids.includes(user.id) : false;
                const visual = getPriorityVisualTier(r.priority_label);
                const accentBorder =
                  visual.colorName === 'red'
                    ? 'border-l-4 border-l-[#EF4444]'
                    : visual.colorName === 'yellow'
                    ? 'border-l-4 border-l-[#F59E0B]'
                    : 'border-l-4 border-l-[#10B981]';

                return (
                  <Link
                    key={r.id}
                    to={`/report/${r.id}`}
                    className={`border border-slate-200 ${accentBorder} rounded-xl p-4 hover:border-slate-300 transition-colors flex flex-col justify-between space-y-3 bg-white`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-500">{r.id}</span>
                        <PriorityIndicator label={r.priority_label} score={r.priority_score} />
                      </div>
                      <p className="text-sm font-bold text-[#14213D] line-clamp-2">{r.title}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {t.categories[r.category]} · {r.locality}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <StatusIndicator status={r.status} />
                      <button
                        type="button"
                        onClick={(e) => handleUpvote(e, r.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                          upvoted
                            ? 'bg-[#14213D] text-white border-[#14213D]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <ThumbsUp className="w-3 h-3" />
                        <span className="tabular-nums">{r.upvote_count}</span>
                      </button>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Civic Campaign & Government Grievance Box */}
        <GovCampaignBox defaultLocality={user?.locality} />
      </div>
    </DashboardLayout>
  );
}
