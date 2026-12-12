import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import {
  FRAUD_PATTERN_STATS,
  HIGH_RISK_LOCATIONS,
  MONTHLY_STATS,
} from '../data/mockData';
import { PaymentMethod, TransactionRecord } from '../types/fraud';
import { exportRowsToCsv } from '../utils/ruleEngine';
import { MonthlyFraudChart } from './Charts';

interface AnalyticsReportsPageProps {
  transactions: TransactionRecord[];
}

export const AnalyticsReportsPage: React.FC<AnalyticsReportsPageProps> = ({
  transactions,
}) => {
  const paymentDistribution = useMemo(() => {
    const methods: PaymentMethod[] = ['UPI', 'Credit Card', 'Debit Card', 'Net Banking'];
    const baselineCounts: Record<PaymentMethod, { total: number; flagged: number; amount: number }> = {
      UPI: { total: 4820, flagged: 148, amount: 138400 },
      'Credit Card': { total: 5210, flagged: 194, amount: 289500 },
      'Debit Card': { total: 2940, flagged: 78, amount: 84200 },
      'Net Banking': { total: 1572, flagged: 64, amount: 174800 },
    };

    transactions.forEach((tx) => {
      if (tx.status !== 'Legitimate') {
        baselineCounts[tx.paymentMethod].flagged += 1;
        baselineCounts[tx.paymentMethod].amount += tx.amount;
      }
      baselineCounts[tx.paymentMethod].total += 1;
    });

    const totalFlagged = methods.reduce((acc, m) => acc + baselineCounts[m].flagged, 0);
    return methods.map((method) => ({
      method,
      total: baselineCounts[method].total,
      flagged: baselineCounts[method].flagged,
      amount: baselineCounts[method].amount,
      sharePct: (baselineCounts[method].flagged / Math.max(1, totalFlagged)) * 100,
    }));
  }, [transactions]);

  const totalEstimatedSaved = MONTHLY_STATS.reduce((acc, m) => acc + m.blockedAmount, 0);

  const handleExportMonthlyCsv = () => {
    exportRowsToCsv(
      'fraudshield_monthly_analytics_2026.csv',
      ['Month', 'Total Transactions', 'Fraud Cases', 'Estimated Amount Saved (USD)', 'Demo Detection Rate (%)'],
      MONTHLY_STATS.map((m) => [
        m.month,
        m.totalVolume,
        m.fraudCases,
        m.blockedAmount,
        m.detectionRateDemo,
      ])
    );
  };

  const handleExportTransactionsCsv = () => {
    exportRowsToCsv(
      'fraudshield_transactions_report.csv',
      ['Transaction ID', 'Customer ID', 'Customer Name', 'Amount (USD)', 'Timestamp', 'Payment Method', 'Location', 'Status', 'Risk Score'],
      transactions.map((t) => [
        t.id,
        t.customerId,
        t.customerName,
        t.amount.toFixed(2),
        t.timestamp,
        t.paymentMethod,
        t.location,
        t.status,
        t.riskScore,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Export Header & Estimated Savings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 rounded-xl bg-navy-900 text-white border border-navy-800 p-5 flex flex-col justify-between">
          <div>
            <span className="text-xs font-medium text-slate-300">
              Fraud Amount Saved (Estimated Demo Metric)
            </span>
            <p className="mt-2 text-3xl font-bold font-display text-white tabular-nums">
              ${totalEstimatedSaved.toLocaleString('en-US')}
            </p>
            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
              Cumulative 6-month estimated loss prevented across simulated card, UPI, and wire holds.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-navy-800 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportMonthlyCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Monthly CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportTransactionsCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-navy-800 hover:bg-navy-700 border border-navy-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Ledger CSV</span>
            </button>
          </div>
        </div>

        {/* Simulated Detection Performance Metrics */}
        <div className="lg:col-span-8 rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Fraud Detection Performance Metrics
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Simulated benchmark evaluation metrics (demo figures, not live production ML telemetry)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-lg border border-slate-200 p-3.5 bg-slate-50/50">
              <span className="text-xs text-slate-500 block">Precision (Demo)</span>
              <span className="text-xl font-bold font-display text-slate-900 tabular-nums mt-1 block">
                94.2%
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">True fraud / flagged</span>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5 bg-slate-50/50">
              <span className="text-xs text-slate-500 block">Recall (Demo)</span>
              <span className="text-xl font-bold font-display text-slate-900 tabular-nums mt-1 block">
                91.8%
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">Captured vs total</span>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5 bg-slate-50/50">
              <span className="text-xs text-slate-500 block">False Positive Rate</span>
              <span className="text-xl font-bold font-display text-purple-700 tabular-nums mt-1 block">
                1.4%
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">Simulated customer friction</span>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5 bg-slate-50/50">
              <span className="text-xs text-slate-500 block">Rule Triage Target</span>
              <span className="text-xl font-bold font-display text-blue-700 tabular-nums mt-1 block">
                &lt; 120ms
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">Heuristic scoring latency</span>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Trend & Common Patterns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Monthly Fraud Prevention Trend</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Estimated dollar amount blocked per month (Jul–Dec 2026)
            </p>
          </div>
          <MonthlyFraudChart data={MONTHLY_STATS} />
        </div>

        <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Most Common Fraud Patterns</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Breakdown by attack vector across flagged incidents
            </p>
          </div>
          <div className="space-y-4">
            {FRAUD_PATTERN_STATS.map((item) => (
              <div key={item.pattern}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-800">{item.pattern}</span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {item.cases} cases · {item.sharePct}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${item.sharePct * 2.5}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* High-Risk Locations & Payment Method Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">High-Risk Transaction Locations</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Corridors with elevated anomaly frequency and blocked exposure
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-4">Location / Corridor</th>
                  <th className="py-2.5 px-4 text-right">Flagged Tx</th>
                  <th className="py-2.5 px-4 text-right">Fraud Rate</th>
                  <th className="py-2.5 px-4 text-right">Est. Blocked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {HIGH_RISK_LOCATIONS.map((loc) => (
                  <tr key={loc.location} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium text-slate-900">{loc.location}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {loc.flaggedTx}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-red-700 font-semibold">
                      {loc.fraudRatePct}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      ${loc.blockedAmount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Payment Method Fraud Distribution</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Flagged transaction share across UPI, Cards, and Net Banking
            </p>
          </div>
          <div className="p-5 space-y-4">
            {paymentDistribution.map((pm) => (
              <div key={pm.method} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{pm.method}</span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {pm.flagged} flagged ({pm.sharePct.toFixed(1)}%) · ${pm.amount.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-purple-600"
                    style={{ width: `${Math.min(100, pm.sharePct * 1.8)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Monthly Statistics Table */}
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Monthly Fraud Statistics Ledger</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Simulated monthly totals available for CSV export
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportMonthlyCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download CSV</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Month</th>
                <th className="py-3 px-4 text-right">Total Transactions</th>
                <th className="py-3 px-4 text-right">Fraud Cases</th>
                <th className="py-3 px-4 text-right">Est. Amount Saved</th>
                <th className="py-3 px-4 text-right">Detection Rate (Demo)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {MONTHLY_STATS.map((row) => (
                <tr key={row.month} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900">{row.month}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {row.totalVolume.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-red-700 font-semibold">
                    {row.fraudCases}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 font-semibold">
                    ${row.blockedAmount.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                    {row.detectionRateDemo}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
