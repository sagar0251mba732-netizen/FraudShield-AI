import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PaymentMethod, TransactionRecord, TransactionStatus } from '../types/fraud';
import { TransactionStatusLabel } from './StatusBadge';

interface TransactionManagementPageProps {
  transactions: TransactionRecord[];
  onAnalyzeTransaction: (tx: TransactionRecord) => void;
}

type SortField = 'timestamp' | 'amount' | 'riskScore' | 'status';

export const TransactionManagementPage: React.FC<TransactionManagementPageProps> = ({
  transactions,
  onAnalyzeTransaction,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TransactionStatus>('All');
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');
  const [sortField, setSortField] = useState<SortField>('timestamp');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);

  const filteredAndSorted = useMemo(() => {
    const filtered = transactions.filter((tx) => {
      if (statusFilter !== 'All' && tx.status !== statusFilter) return false;
      if (methodFilter !== 'All' && tx.paymentMethod !== methodFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          tx.id.toLowerCase().includes(q) ||
          tx.customerId.toLowerCase().includes(q) ||
          tx.customerName.toLowerCase().includes(q) ||
          tx.location.toLowerCase().includes(q) ||
          tx.merchantCategory.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'timestamp') {
        cmp = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      } else if (sortField === 'amount') {
        cmp = a.amount - b.amount;
      } else if (sortField === 'riskScore') {
        cmp = a.riskScore - b.riskScore;
      } else if (sortField === 'status') {
        cmp = a.status.localeCompare(b.status);
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [transactions, statusFilter, methodFilter, search, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredAndSorted.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Transaction ID, Customer, Location, Merchant..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by transaction status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'All' | TransactionStatus);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Statuses</option>
            <option value="Legitimate">Legitimate</option>
            <option value="Suspicious">Suspicious</option>
            <option value="Fraudulent">Fraudulent</option>
          </select>

          <select
            aria-label="Filter by payment method"
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value as 'All' | PaymentMethod);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Methods</option>
            <option value="UPI">UPI</option>
            <option value="Credit Card">Credit Card</option>
            <option value="Debit Card">Debit Card</option>
            <option value="Net Banking">Net Banking</option>
          </select>

          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value={8}>8 / page</option>
            <option value={15}>15 / page</option>
            <option value={25}>25 / page</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 tracking-wide">
                <th className="py-3 px-4">Transaction ID</th>
                <th className="py-3 px-4">Customer ID</th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('amount')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Amount</span>
                    <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort('timestamp')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Date &amp; Time</span>
                    <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Status</span>
                    <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('riskScore')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Risk Score</span>
                    <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No transactions match your search or filter selections.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((tx) => {
                  const rowTint =
                    tx.status === 'Fraudulent'
                      ? 'bg-red-50/30 hover:bg-red-50/60'
                      : tx.status === 'Suspicious'
                        ? 'bg-amber-50/25 hover:bg-amber-50/50'
                        : 'hover:bg-slate-50/70';

                  return (
                    <tr
                      key={tx.id}
                      onClick={() => setSelectedTx(tx)}
                      className={`cursor-pointer transition-colors ${rowTint}`}
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {tx.id}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono text-slate-900">{tx.customerId}</div>
                        <div className="text-[11px] text-slate-500">{tx.customerName}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        ${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {new Date(tx.timestamp).toLocaleString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{tx.paymentMethod}</td>
                      <td className="py-3 px-4 text-slate-700">{tx.location}</td>
                      <td className="py-3 px-4">
                        <TransactionStatusLabel status={tx.status} />
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">
                        <span
                          className={
                            tx.riskScore >= 80
                              ? 'text-red-700'
                              : tx.riskScore >= 45
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }
                        >
                          {tx.riskScore}/100
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span className="tabular-nums">
            Showing {(safePage - 1) * pageSize + (paginatedRows.length > 0 ? 1 : 0)}–
            {(safePage - 1) * pageSize + paginatedRows.length} of {filteredAndSorted.length} transactions
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-medium text-slate-700"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <span className="px-2 font-mono tabular-nums text-slate-700">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-medium text-slate-700"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Transaction Inspection Modal */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/60 flex items-center justify-center p-4"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-mono text-slate-500">Transaction Detail Record</span>
                <h3 className="text-lg font-bold font-display text-slate-900 mt-0.5">
                  {selectedTx.id}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close transaction details"
                onClick={() => setSelectedTx(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Customer</span>
                <span className="font-semibold text-slate-900">
                  {selectedTx.customerName} ({selectedTx.customerId})
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Amount</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  ${selectedTx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Payment Method</span>
                <span className="font-medium text-slate-900">{selectedTx.paymentMethod}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Merchant Category</span>
                <span className="font-medium text-slate-900">{selectedTx.merchantCategory}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Location &amp; IP</span>
                <span className="font-mono text-slate-800">
                  {selectedTx.location} · {selectedTx.ipAddress}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Device Fingerprint</span>
                <span className="text-slate-800">{selectedTx.deviceInfo}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Classification</span>
                <div className="mt-0.5">
                  <TransactionStatusLabel status={selectedTx.status} />
                </div>
              </div>
              <div>
                <span className="text-slate-500 block">Risk Score</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {selectedTx.riskScore}/100
                </span>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
              <span className="font-semibold text-slate-900 block mb-1">Historical Context</span>
              {selectedTx.previousHistory}
              {selectedTx.flaggedReason && (
                <p className="mt-1.5 text-red-700 font-medium">
                  Flagged Signal: {selectedTx.flaggedReason}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onAnalyzeTransaction(selectedTx);
                  setSelectedTx(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Re-Analyze in AI Engine</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
