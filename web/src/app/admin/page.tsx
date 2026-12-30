'use client';

import { localDemoWrites } from '@/lib/demoMode';
import Link from 'next/link';

import { useEffect, useState, useCallback } from 'react';
import { CheckCircle, RefreshCw, Star, XCircle } from 'lucide-react';
import { api } from '@/lib/api';
import TopBar from '@/components/TopBar';

type AdminTab = 'submissions' | 'businesses' | 'stages';

function LocalModerationPage() {
  const [tab, setTab] = useState<AdminTab>('submissions');
  const [stats, setStats] = useState<any>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [stages, setStages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, subs, biz, st] = await Promise.all([
        api.adminDashboard(),
        api.adminSubmissions('all'),
        api.adminBusinesses('all'),
        api.adminStages('all'),
      ]);
      setStats(dash.stats);
      setSubmissions(subs.submissions || []);
      setBusinesses(biz.businesses || []);
      setStages(st.stages || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  const handleApprove = async (id: string, name: string) => {
    setBusyId(id);
    try {
      await api.adminApproveSubmission(id);
      showToast(`Approved "${name}" — now visible in the directory.`);
      await loadAll();
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id: string, name: string) => {
    setBusyId(id);
    try {
      await api.adminRejectSubmission(id);
      showToast(`Rejected "${name}".`);
      await loadAll();
    } finally {
      setBusyId(null);
    }
  };

  const handleBusinessStatus = async (id: string, status: string) => {
    setBusyId(id);
    try {
      await api.adminSetBusinessStatus(id, status);
      showToast(`Business status updated to ${status.replace('_', ' ')}.`);
      await loadAll();
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStage = async (id: string, currentlyActive: boolean) => {
    setBusyId(id);
    try {
      if (currentlyActive) {
        await api.adminDeactivateStage(id);
        showToast('Stage paused.');
      } else {
        await api.adminActivateStage(id);
        showToast('Stage activated.');
      }
      await loadAll();
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <TopBar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary tracking-tight">
              Directory Moderation
            </h1>
            <p className="text-sm text-secondary mt-1">
              Review community submissions, verify businesses, and activate matatu stages.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="btn-secondary inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {feedback && (
          <div className="bg-accent-soft border border-accent/20 text-accent text-sm rounded-xl px-4 py-3 font-medium">
            {feedback}
          </div>
        )}

        {/* Summary KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          {[
            { label: 'Total businesses', value: stats?.totalBusinesses ?? 0 },
            { label: 'Pending submissions', value: pendingCount },
            { label: 'Matatu stages', value: stats?.totalStages ?? 0 },
            { label: 'Total reviews', value: stats?.totalReviews ?? 0 },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-border rounded-xl p-5">
              <p className="text-xs text-muted">{kpi.label}</p>
              <p className="text-3xl font-bold text-primary mt-1">{kpi.value}</p>
            </div>
          ))}
        </section>

        {/* Tabs */}
        <div className="flex items-center gap-1 bg-surface p-1 rounded-lg border border-border w-fit">
          {([
            { id: 'submissions', label: `Submissions (${pendingCount} pending)` },
            { id: 'businesses', label: `Businesses (${businesses.length})` },
            { id: 'stages', label: `Matatu Stages (${stages.length})` },
          ] as Array<{ id: AdminTab; label: string }>).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id ? 'bg-white text-primary shadow-sm' : 'text-secondary hover:text-primary'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Tables */}
        <div className="bg-white border border-border rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted">Loading directory records...</div>
          ) : tab === 'submissions' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface border-b border-border text-xs text-muted">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Listing</th>
                    <th className="text-left px-4 py-3 font-medium">Type</th>
                    <th className="text-left px-4 py-3 font-medium">Submitted By</th>
                    <th className="text-left px-4 py-3 font-medium">Status</th>
                    <th className="text-right px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {submissions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-muted">
                        No submissions yet.
                      </td>
                    </tr>
                  )}
                  {submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-canvas">
                      <td className="px-4 py-3 font-medium text-primary">
                        <div>{sub.targetName}</div>
                        <div className="text-xs text-muted font-normal">
                          {(sub.data?.address as string) || (sub.data?.city as string) || ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-secondary capitalize text-xs">
                        {String(sub.submissionType || '').replace(/_/g, ' ')}
                      </td>
                      <td className="px-4 py-3 text-secondary text-xs">
                        {sub.submittedByName || 'Community User'}
                      </td>
                      <td className="px-4 py-3 text-xs capitalize">
                        <span
                          className={
                            sub.status === 'approved'
                              ? 'text-accent font-medium'
                              : sub.status === 'rejected'
                                ? 'text-danger font-medium'
                                : 'text-warning font-medium'
                          }
                        >
                          {sub.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {sub.status === 'pending' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === sub.id}
                              onClick={() => handleApprove(sub.id, sub.targetName)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-accent text-white hover:bg-accent-hover disabled:opacity-50"
                            >
                              <CheckCircle className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              disabled={busyId === sub.id}
                              onClick={() => handleReject(sub.id, sub.targetName)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-border text-danger hover:bg-red-50 disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted">Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : tab === 'businesses' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface border-b border-border text-xs text-muted">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Name</th>
                    <th className="text-left px-4 py-3 font-medium">Category</th>
                    <th className="text-left px-4 py-3 font-medium">Town</th>
                    <th className="text-left px-4 py-3 font-medium">Rating</th>
                    <th className="text-right px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {businesses.map((biz) => (
                    <tr key={biz.id} className="hover:bg-canvas">
                      <td className="px-4 py-3 font-medium text-primary">{biz.name}</td>
                      <td className="px-4 py-3 text-secondary text-xs">{biz.category?.name || '-'}</td>
                      <td className="px-4 py-3 text-secondary text-xs">{biz.city?.name || biz.cityName || '-'}</td>
                      <td className="px-4 py-3 text-xs text-secondary">
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {biz.rating > 0 ? biz.rating.toFixed(1) : 'New'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <select
                          aria-label={`Status for ${biz.name}`}
                          value={biz.status}
                          disabled={busyId === biz.id}
                          onChange={(e) => handleBusinessStatus(biz.id, e.target.value)}
                          className="text-xs border border-border rounded-lg px-2.5 py-1.5 bg-white text-primary"
                        >
                          <option value="active">Active</option>
                          <option value="pending_review">Pending review</option>
                          <option value="inactive">Inactive</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface border-b border-border text-xs text-muted">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Stage Name</th>
                    <th className="text-left px-4 py-3 font-medium">Town</th>
                    <th className="text-left px-4 py-3 font-medium">Type</th>
                    <th className="text-left px-4 py-3 font-medium">Routes</th>
                    <th className="text-right px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {stages.map((stage) => (
                    <tr key={stage.id} className="hover:bg-canvas">
                      <td className="px-4 py-3 font-medium text-primary">{stage.name}</td>
                      <td className="px-4 py-3 text-secondary text-xs">{stage.city?.name || stage.cityName || '-'}</td>
                      <td className="px-4 py-3 text-secondary text-xs capitalize">{stage.stageType}</td>
                      <td className="px-4 py-3 text-secondary text-xs">{stage._count?.routes || 0}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={busyId === stage.id}
                          onClick={() => handleToggleStage(stage.id, stage.isActive)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 ${
                            stage.isActive
                              ? 'border border-border text-secondary hover:bg-surface'
                              : 'bg-accent text-white hover:bg-accent-hover'
                          }`}
                        >
                          {stage.isActive ? 'Pause' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function ModerationPage() {
  if (localDemoWrites) return <LocalModerationPage />;
  return <><TopBar /><main className="max-w-3xl mx-auto px-6 py-16"><h1 className="text-2xl font-bold">Moderation is disabled</h1><p className="mt-4">This is a read-only sample-data demo. No public moderation or accounts are enabled.</p><Link href="/" className="inline-block mt-4 underline">Back to Explore</Link></main></>;
}
