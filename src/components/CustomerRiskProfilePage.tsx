import React, { useMemo, useState } from 'react';
import { Search, ShieldCheck, UserCheck } from 'lucide-react';
import { CustomerProfile, RiskLevel, TransactionRecord } from '../types/fraud';
import { RiskLevelLabel, TransactionStatusLabel } from './StatusBadge';

interface CustomerRiskProfilePageProps {
  customers: CustomerProfile[];
  transactions: TransactionRecord[];
  onRunCustomerCheck: (customer: CustomerProfile) => void;
}

export const CustomerRiskProfilePage: React.FC<CustomerRiskProfilePageProps> = ({
  customers,
  transactions,
  onRunCustomerCheck,
}) => {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | RiskLevel>('ALL');
  const [selectedId, setSelectedId] = useState<string>(customers[0]?.id ?? '');

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (riskFilter !== 'ALL' && c.riskRating !== riskFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.id.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.typicalLocation.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [customers, riskFilter, search]);

  const selectedCustomer =
    customers.find((c) => c.id === selectedId) || filteredCustomers[0] || null;

  const customerTransactions = useMemo(() => {
    if (!selectedCustomer) return [];
    return transactions.filter((t) => t.customerId === selectedCustomer.id);
  }, [transactions, selectedCustomer]);

  return (
    <div className="space-y-5">
      {/* Demo Data Notice + Filter Bar */}
      <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-600">
          <UserCheck className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
          <span>
            Displaying fictional demo customer profiles and behavioral spending baselines.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Customer ID or Name..."
              className="rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            aria-label="Filter by customer risk rating"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as 'ALL' | RiskLevel)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="ALL">All Risk Ratings</option>
            <option value="CRITICAL">Critical Risk</option>
            <option value="HIGH">High Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="LOW">Low Risk</option>
          </select>
        </div>
      </div>

      {/* Main Split: Customer Table + Detail Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Customer ID</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4 text-right">Total Transactions</th>
                  <th className="py-3 px-4 text-right">Avg Amount</th>
                  <th className="py-3 px-4">Risk Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No fictional customer profiles match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((c) => {
                    const isSelected = selectedCustomer?.id === c.id;
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedId(c.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                          {c.id}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{c.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {c.segment} · {c.typicalLocation}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                          {c.totalTransactions.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                          ${c.averageAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-4">
                          <RiskLevelLabel level={c.riskRating} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Customer Monitoring Profile */}
        <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-5">
          {selectedCustomer ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[11px] font-mono text-slate-500">
                    {selectedCustomer.id} · {selectedCustomer.segment}
                  </span>
                  <h3 className="text-lg font-bold font-display text-slate-900 mt-0.5">
                    {selectedCustomer.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedCustomer.email}</p>
                </div>
                <RiskLevelLabel level={selectedCustomer.riskRating} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 p-3 bg-slate-50/50">
                  <span className="text-slate-500 block">Total Transactions</span>
                  <span className="text-base font-bold font-mono text-slate-900 tabular-nums mt-0.5 block">
                    {selectedCustomer.totalTransactions}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 bg-slate-50/50">
                  <span className="text-slate-500 block">Average Tx Amount</span>
                  <span className="text-base font-bold font-mono text-slate-900 tabular-nums mt-0.5 block">
                    ${selectedCustomer.averageAmount.toFixed(2)}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 bg-slate-50/50">
                  <span className="text-slate-500 block">Typical Home Region</span>
                  <span className="font-semibold text-slate-900 mt-0.5 block">
                    {selectedCustomer.typicalLocation}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 bg-slate-50/50">
                  <span className="text-slate-500 block">Enrolled Device</span>
                  <span className="font-semibold text-slate-900 mt-0.5 block truncate">
                    {selectedCustomer.knownDevice}
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold text-slate-700">Recent Customer Activity</h4>
                  <span className="text-[11px] font-mono text-slate-500">
                    {selectedCustomer.flaggedCount} historical flags
                  </span>
                </div>

                {customerTransactions.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">
                    No active session events logged for this customer.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {customerTransactions.slice(0, 4).map((tx) => (
                      <div key={tx.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-mono font-semibold text-slate-900">
                            {tx.id} · {tx.paymentMethod}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {tx.location} · {tx.merchantCategory}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono font-semibold text-slate-900 tabular-nums">
                            ${tx.amount.toFixed(2)}
                          </div>
                          <TransactionStatusLabel status={tx.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onRunCustomerCheck(selectedCustomer)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white transition-colors"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Simulate New Transaction for {selectedCustomer.name}</span>
              </button>
            </>
          ) : (
            <p className="text-xs text-slate-500">Select a customer profile to inspect details.</p>
          )}
        </div>
      </div>
    </div>
  );
};
