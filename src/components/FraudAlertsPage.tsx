import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Filter,
  Search,
  XCircle,
} from 'lucide-react';
import { AlertStatus, FraudAlert, PaymentMethod } from '../types/fraud';
import { AlertSeverityLabel, AlertStatusLabel } from './StatusBadge';

interface FraudAlertsPageProps {
  alerts: FraudAlert[];
  onUpdateAlertStatus: (alertId: string, status: AlertStatus, note?: string) => void;
  onSimulateAlert: () => void;
}

export const FraudAlertsPage: React.FC<FraudAlertsPageProps> = ({
  alerts,
  onUpdateAlertStatus,
  onSimulateAlert,
}) => {
  const [severityFilter, setSeverityFilter] = useState<'all' | 'high-risk' | 'critical'>('all');
  const [statusFilter, setStatusFilter] = useState<'All' | AlertStatus>('All');
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');
  const [dateRangePreset, setDateRangePreset] = useState<'all' | 'today' | '7d' | '30d' | 'custom'>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [query, setQuery] = useState('');

  const filteredAlerts = useMemo(() => {
    const now = new Date('2026-12-12T23:59:59Z').getTime();

    return alerts.filter((alert) => {
      if (severityFilter === 'critical' && alert.severity !== 'Critical') return false;
      if (severityFilter === 'high-risk' && alert.severity !== 'High' && alert.severity !== 'Critical') {
        return false;
      }

      if (statusFilter !== 'All' && alert.status !== statusFilter) return false;
      if (methodFilter !== 'All' && alert.paymentMethod !== methodFilter) return false;

      const ts = new Date(alert.timestamp).getTime();
      if (dateRangePreset === 'today') {
        const alertDay = new Date(alert.timestamp).toISOString().slice(0, 10);
        const todayStr = new Date().toISOString().slice(0, 10);
        if (alertDay !== todayStr && alertDay !== '2026-12-12') return false;
      } else if (dateRangePreset === '7d') {
        if (now - ts > 7 * 86400000) return false;
      } else if (dateRangePreset === '30d') {
        if (now - ts > 30 * 86400000) return false;
      } else if (dateRangePreset === 'custom') {
        if (customStart && new Date(alert.timestamp) < new Date(customStart)) return false;
        if (customEnd) {
          const endBound = new Date(customEnd);
          endBound.setHours(23, 59, 59, 999);
          if (new Date(alert.timestamp) > endBound) return false;
        }
      }

      if (query.trim()) {
        const q = query.toLowerCase();
        const matches =
          alert.id.toLowerCase().includes(q) ||
          alert.customerId.toLowerCase().includes(q) ||
          alert.customerName.toLowerCase().includes(q) ||
          alert.transactionId.toLowerCase().includes(q) ||
          alert.reason.toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [alerts, severityFilter, statusFilter, methodFilter, dateRangePreset, customStart, customEnd, query]);

  const counts = useMemo(() => {
    return {
      newCount: alerts.filter((a) => a.status === 'New').length,
      investigating: alerts.filter((a) => a.status === 'Investigating').length,
      critical: alerts.filter((a) => a.severity === 'Critical' && a.status !== 'Resolved' && a.status !== 'Dismissed').length,
      resolved: alerts.filter((a) => a.status === 'Resolved').length,
    };
  }, [alerts]);

  return (
    <div className="space-y-5">
      {/* Alert Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <span className="text-xs font-medium text-slate-500">New Unassigned</span>
          <p className="mt-1 text-2xl font-bold font-display text-blue-700 tabular-nums">{counts.newCount}</p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <span className="text-xs font-medium text-slate-500">Under Investigation</span>
          <p className="mt-1 text-2xl font-bold font-display text-purple-700 tabular-nums">{counts.investigating}</p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <span className="text-xs font-medium text-slate-500">Open Critical Alerts</span>
          <p className="mt-1 text-2xl font-bold font-display text-red-700 tabular-nums">{counts.critical}</p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <span className="text-xs font-medium text-slate-500">Resolved Cases</span>
          <p className="mt-1 text-2xl font-bold font-display text-emerald-700 tabular-nums">{counts.resolved}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented severity tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setSeverityFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                severityFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Alerts
            </button>
            <button
              type="button"
              onClick={() => setSeverityFilter('high-risk')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                severityFilter === 'high-risk' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              High-Risk Alerts
            </button>
            <button
              type="button"
              onClick={() => setSeverityFilter('critical')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                severityFilter === 'critical' ? 'bg-red-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Critical Alerts
            </button>
          </div>

          <button
            type="button"
            onClick={onSimulateAlert}
            className="px-3.5 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-xs font-medium text-white transition-colors whitespace-nowrap"
          >
            Simulate Incoming Alert
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Alert ID, Customer, Reason..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            aria-label="Filter by alert status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | AlertStatus)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">Status: All</option>
            <option value="New">Status: New</option>
            <option value="Investigating">Status: Investigating</option>
            <option value="Resolved">Status: Resolved</option>
            <option value="Dismissed">Status: Dismissed</option>
          </select>

          <select
            aria-label="Filter by transaction type"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as 'All' | PaymentMethod)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">Payment Type: All</option>
            <option value="UPI">UPI</option>
            <option value="Credit Card">Credit Card</option>
            <option value="Debit Card">Debit Card</option>
            <option value="Net Banking">Net Banking</option>
          </select>

          <select
            aria-label="Filter by date range"
            value={dateRangePreset}
            onChange={(e) => setDateRangePreset(e.target.value as typeof dateRangePreset)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">Date Range: All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="custom">Custom Date Range</option>
          </select>
        </div>

        {dateRangePreset === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
            <span className="text-slate-500 inline-flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" aria-hidden="true" /> Custom Range:
            </span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
          </div>
        )}
      </div>

      {/* Alerts List Table */}
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 tracking-wide">
                <th className="py-3 px-4">Alert &amp; Timestamp</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Risk Score</th>
                <th className="py-3 px-4">Detection Reason</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No fraud alerts match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-mono font-semibold text-slate-900">{alert.id}</div>
                      <div className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
                        {new Date(alert.timestamp).toLocaleString('en-US', {
                          month: 'short',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {alert.paymentMethod} · {alert.location}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="font-medium text-slate-900">{alert.customerName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{alert.customerId}</div>
                    </td>

                    <td className="py-3.5 px-4 align-top text-right font-mono font-semibold text-slate-900 tabular-nums">
                      ${alert.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    <td className="py-3.5 px-4 align-top text-right font-mono font-bold text-slate-900 tabular-nums">
                      {alert.riskScore}/100
                    </td>

                    <td className="py-3.5 px-4 align-top max-w-xs">
                      <p className="text-slate-700 leading-relaxed">{alert.reason}</p>
                      {alert.assignedNote && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          Note: {alert.assignedNote}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <AlertSeverityLabel severity={alert.severity} />
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <AlertStatusLabel status={alert.status} />
                    </td>

                    <td className="py-3.5 px-4 align-top text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {alert.status !== 'Investigating' && alert.status !== 'Resolved' && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateAlertStatus(
                                alert.id,
                                'Investigating',
                                'Assigned to fraud operations analyst.'
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-purple-200 bg-purple-50/70 hover:bg-purple-100 text-[11px] font-medium text-purple-800 transition-colors whitespace-nowrap"
                          >
                            <Eye className="w-3 h-3" aria-hidden="true" />
                            <span>Investigate</span>
                          </button>
                        )}
                        {alert.status !== 'Resolved' && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateAlertStatus(
                                alert.id,
                                'Resolved',
                                'Verification completed and rule applied.'
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-[11px] font-medium text-emerald-800 transition-colors whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            <span>Resolve</span>
                          </button>
                        )}
                        {alert.status !== 'Dismissed' && alert.status !== 'Resolved' && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateAlertStatus(alert.id, 'Dismissed', 'Dismissed as benign.')
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-[11px] font-medium text-slate-600 transition-colors whitespace-nowrap"
                          >
                            <XCircle className="w-3 h-3" aria-hidden="true" />
                            <span>Dismiss</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
