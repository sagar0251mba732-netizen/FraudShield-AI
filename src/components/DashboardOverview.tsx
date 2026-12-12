import React from 'react';
import {
  Activity,
  ArrowUpRight,
  Pause,
  Play,
  PlusCircle,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  DAILY_VOLUME_SERIES,
  WEEKLY_TREND_SERIES,
} from '../data/mockData';
import { AppSection, FraudAlert, TransactionRecord } from '../types/fraud';
import { DailyVolumeChart, FraudSplitDonutChart, WeeklyTrendChart } from './Charts';
import { RiskLevelLabel, TransactionStatusLabel } from './StatusBadge';
import { classifyRiskLevel } from '../utils/ruleEngine';

interface DashboardOverviewProps {
  transactions: TransactionRecord[];
  alerts: FraudAlert[];
  isLiveStreaming: boolean;
  onToggleStreaming: () => void;
  onSimulateOnce: () => void;
  onNavigate: (section: AppSection) => void;
  onInspectTransaction: (tx: TransactionRecord) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  transactions,
  alerts,
  isLiveStreaming,
  onToggleStreaming,
  onSimulateOnce,
  onNavigate,
  onInspectTransaction,
}) => {
  // Base institutional ledger scale + live delta from session transactions
  const baseTotal = 14542;
  const sessionDelta = Math.max(0, transactions.length - 16);
  const totalTransactions = baseTotal + sessionDelta;
  const transactionsAnalyzed = totalTransactions;

  const sessionFraudTxs = transactions.filter((t) => t.status === 'Fraudulent');
  const sessionSuspiciousTxs = transactions.filter((t) => t.status === 'Suspicious');
  const sessionLegitTxs = transactions.filter((t) => t.status === 'Legitimate');

  const detectedFraudCount = 318 + Math.max(0, sessionFraudTxs.length - 4);
  const sessionFraudAmount = sessionFraudTxs.reduce((acc, t) => acc + t.amount, 0);
  const totalFraudAmount = 412840 + Math.max(0, sessionFraudAmount - 16400);
  const pendingAlertsCount = alerts.filter(
    (a) => a.status === 'New' || a.status === 'Investigating'
  ).length;

  const recentSuspicious = transactions
    .filter((t) => t.status !== 'Legitimate')
    .slice(0, 6);

  const liveStreamSlice = transactions.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* KPI Grid (6 metrics required) */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Transactions</span>
            <span className="text-[11px] font-mono text-slate-400">30D Window</span>
          </div>
          <p className="mt-2 text-2xl font-bold font-display text-slate-900 tabular-nums">
            {totalTransactions.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Active card, UPI &amp; wire settlements
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Transactions Analyzed</span>
            <span className="text-[11px] font-mono text-blue-700 font-medium">100.0% Screened</span>
          </div>
          <p className="mt-2 text-2xl font-bold font-display text-slate-900 tabular-nums">
            {transactionsAnalyzed.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Real-time heuristic &amp; contextual triage
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Fraudulent Transactions Detected</span>
            <span className="text-[11px] font-mono text-red-700 font-medium">High Priority</span>
          </div>
          <p className="mt-2 text-2xl font-bold font-display text-red-700 tabular-nums">
            {detectedFraudCount.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {sessionFraudTxs.length} flagged in active ledger sample
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Fraud Amount</span>
            <span className="text-[11px] font-mono text-slate-400">USD Exposure</span>
          </div>
          <p className="mt-2 text-2xl font-bold font-display text-slate-900 tabular-nums">
            ${totalFraudAmount.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Blocked or held prior to clearing
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Fraud Detection Accuracy</span>
            <span className="text-[11px] font-mono text-purple-700 font-medium">Demo Metric</span>
          </div>
          <p className="mt-2 text-2xl font-bold font-display text-slate-900 tabular-nums">
            96.4%
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Simulated benchmark metric · not a live ML model score
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pending Fraud Alerts</span>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-0.5 whitespace-nowrap"
            >
              <span>Review queue</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2 text-2xl font-bold font-display text-slate-900 tabular-nums">
            {pendingAlertsCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            New or actively investigating cases
          </p>
        </div>
      </section>

      {/* Primary Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Daily Transaction Volume</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Legitimate settlements vs flagged transactions over the past 7 days
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" /> Legitimate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-600 inline-block" /> Flagged
              </span>
            </div>
          </div>
          <DailyVolumeChart data={DAILY_VOLUME_SERIES} />
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Fraudulent vs Legitimate Split</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Classification breakdown across monitored sample transactions
            </p>
          </div>
          <FraudSplitDonutChart
            legitimateCount={13890 + sessionLegitTxs.length}
            suspiciousCount={334 + sessionSuspiciousTxs.length}
            fraudulentCount={detectedFraudCount}
          />
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Demo ledger benchmark</span>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              View full analytics
            </button>
          </div>
        </div>
      </section>

      {/* Weekly Trend & Live Monitoring Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Weekly Fraud Detection Trend</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Suspicious alerts, confirmed fraud, and false positive trajectory
              </p>
            </div>
          </div>
          <WeeklyTrendChart data={WEEKLY_TREND_SERIES} />
        </div>

        {/* Live Transaction Monitoring Panel */}
        <div className="lg:col-span-6 rounded-xl bg-navy-900 text-white border border-navy-800 p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white">Live Transaction Monitor</h2>
                {isLiveStreaming && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                    <span>Streaming</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Simulated real-time authorization feed with automatic alert triage
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onSimulateOnce}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 text-xs font-medium text-slate-100 border border-navy-700 transition-colors whitespace-nowrap"
              >
                <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Simulate Tx</span>
              </button>
              <button
                type="button"
                onClick={onToggleStreaming}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isLiveStreaming
                    ? 'bg-red-600/90 hover:bg-red-600 text-white'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                {isLiveStreaming ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause Feed</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Resume Feed</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex-1 divide-y divide-navy-800">
            {liveStreamSlice.map((tx) => {
              const riskColor =
                tx.status === 'Fraudulent'
                  ? 'text-red-400'
                  : tx.status === 'Suspicious'
                    ? 'text-amber-300'
                    : 'text-emerald-400';
              return (
                <div
                  key={tx.id}
                  onClick={() => onInspectTransaction(tx)}
                  className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-navy-850/70 px-2 -mx-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-white">{tx.id}</span>
                      <span className="text-slate-400" aria-hidden="true">·</span>
                      <span className="text-slate-200 truncate">{tx.customerName}</span>
                      <span className="text-slate-400 hidden sm:inline" aria-hidden="true">·</span>
                      <span className="text-slate-400 hidden sm:inline">{tx.paymentMethod}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                      {tx.location} · {tx.merchantCategory}
                    </p>
                  </div>

                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <div className="text-xs font-semibold text-white">
                      ${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className={`text-[11px] font-medium ${riskColor}`}>
                      {tx.status} ({tx.riskScore})
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 pt-3 border-t border-navy-800 flex items-center justify-between text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-blue-400" aria-hidden="true" />
              <span>Click any event to inspect in AI Detection Engine</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('detection')}
              className="text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Run Manual Check</span>
            </button>
          </div>
        </div>
      </section>

      {/* Recent Suspicious Transactions Table */}
      <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Suspicious &amp; Flagged Transactions</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              High-priority events routed for fraud analyst verification
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
          >
            View All Transactions
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 tracking-wide">
                <th className="py-3 px-4">Transaction</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Method &amp; Location</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Risk Score</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recentSuspicious.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-mono text-xs font-semibold text-slate-900">{tx.id}</div>
                    <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {new Date(tx.timestamp).toLocaleString('en-US', {
                        month: 'short',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900 text-xs">{tx.customerName}</div>
                    <div className="text-[11px] font-mono text-slate-500">{tx.customerId}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-xs text-slate-800">{tx.paymentMethod}</div>
                    <div className="text-[11px] text-slate-500">{tx.location}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    ${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4">
                    <TransactionStatusLabel status={tx.status} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex flex-col items-end">
                      <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                        {tx.riskScore}/100
                      </span>
                      <RiskLevelLabel level={classifyRiskLevel(tx.riskScore)} />
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onInspectTransaction(tx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 hover:border-blue-300 hover:bg-blue-50/60 text-xs font-medium text-blue-700 transition-colors whitespace-nowrap"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Analyze</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
