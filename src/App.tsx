import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Cpu,
  CreditCard,
  LayoutDashboard,
  Menu,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AnalyticsReportsPage } from './components/AnalyticsReportsPage';
import { CustomerRiskProfilePage } from './components/CustomerRiskProfilePage';
import { DashboardOverview } from './components/DashboardOverview';
import { FraudAlertsPage } from './components/FraudAlertsPage';
import { FraudDetectionEngine } from './components/FraudDetectionEngine';
import { TransactionManagementPage } from './components/TransactionManagementPage';
import {
  FICTIONAL_CUSTOMERS,
  INITIAL_ALERTS,
  INITIAL_TRANSACTIONS,
  generateSimulatedTransaction,
} from './data/mockData';
import {
  AlertStatus,
  AnalysisInput,
  AnalysisResult,
  AppSection,
  CustomerProfile,
  FraudAlert,
  TransactionRecord,
} from './types/fraud';

const STORAGE_KEY_TX = 'fraudshield_transactions_v1';
const STORAGE_KEY_ALERTS = 'fraudshield_alerts_v1';

const NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    label: 'Dashboard Overview',
    subtitle: 'KPIs, live transaction feed, and risk summary',
    icon: LayoutDashboard,
  },
  {
    id: 'detection',
    label: 'AI Detection Engine',
    subtitle: 'Interactive fraud scoring and contextual explanation',
    icon: Cpu,
  },
  {
    id: 'alerts',
    label: 'Fraud Alerts',
    subtitle: 'Real-time alert queue, severity filtering, and triage',
    icon: AlertTriangle,
  },
  {
    id: 'transactions',
    label: 'Transactions',
    subtitle: 'Searchable ledger with risk score and status indicators',
    icon: CreditCard,
  },
  {
    id: 'analytics',
    label: 'Analytics & Reports',
    subtitle: 'Fraud trends, attack patterns, and CSV export',
    icon: BarChart3,
  },
  {
    id: 'customers',
    label: 'Customer Risk Profiles',
    subtitle: 'Fictional demo customer baselines and anomaly history',
    icon: Users,
  },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isLiveStreaming, setIsLiveStreaming] = useState(true);

  const [transactions, setTransactions] = useState<TransactionRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TX);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_TRANSACTIONS;
  });

  const [alerts, setAlerts] = useState<FraudAlert[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ALERTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_ALERTS;
  });

  const [prefillInput, setPrefillInput] = useState<AnalysisInput | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TX, JSON.stringify(transactions.slice(0, 100)));
    } catch {
      // ignore storage quota errors
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ALERTS, JSON.stringify(alerts.slice(0, 80)));
    } catch {
      // ignore storage quota errors
    }
  }, [alerts]);

  const triggerSimulatedEvent = useCallback(() => {
    const { transaction, alert } = generateSimulatedTransaction();
    setTransactions((prev) => [transaction, ...prev].slice(0, 100));
    if (alert) {
      setAlerts((prev) => [alert, ...prev].slice(0, 80));
    }
  }, []);

  useEffect(() => {
    if (!isLiveStreaming) return;
    const timer = window.setInterval(() => {
      triggerSimulatedEvent();
    }, 9000);
    return () => window.clearInterval(timer);
  }, [isLiveStreaming, triggerSimulatedEvent]);

  const handleUpdateAlertStatus = (alertId: string, status: AlertStatus, note?: string) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId
          ? {
              ...a,
              status,
              assignedNote: note ?? a.assignedNote,
            }
          : a
      )
    );
  };

  const handleInspectTransaction = (tx: TransactionRecord) => {
    const timeStr = new Date(tx.timestamp).toISOString().slice(11, 16);
    setPrefillInput({
      transactionId: tx.id,
      customerId: tx.customerId,
      amount: tx.amount,
      transactionType: tx.paymentMethod,
      location: tx.location,
      deviceInfo: tx.deviceInfo,
      ipAddress: tx.ipAddress,
      transactionTime: timeStr,
      previousHistory: tx.previousHistory,
      merchantCategory: tx.merchantCategory,
    });
    setActiveSection('detection');
  };

  const handleRunCustomerCheck = (customer: CustomerProfile) => {
    setPrefillInput({
      transactionId: `TXN-${Math.floor(905300 + Math.random() * 600)}`,
      customerId: customer.id,
      amount: Number((customer.averageAmount * 4.2).toFixed(2)),
      transactionType: 'Credit Card',
      location: customer.typicalLocation,
      deviceInfo: customer.knownDevice,
      ipAddress: '172.58.44.91',
      transactionTime: '02:15',
      previousHistory: `Customer baseline avg $${customer.averageAmount} across ${customer.totalTransactions} transactions.`,
      merchantCategory: 'Electronics',
      customerAverageAmount: customer.averageAmount,
      customerTypicalLocation: customer.typicalLocation,
      customerKnownDevice: customer.knownDevice,
    });
    setActiveSection('detection');
  };

  const handleRecordAnalyzedTransaction = (input: AnalysisInput, result: AnalysisResult) => {
    const customer = FICTIONAL_CUSTOMERS.find((c) => c.id === input.customerId);
    const status =
      result.riskLevel === 'CRITICAL' || result.riskLevel === 'HIGH'
        ? 'Fraudulent'
        : result.riskLevel === 'MEDIUM'
          ? 'Suspicious'
          : 'Legitimate';

    const now = new Date().toISOString();
    const newTx: TransactionRecord = {
      id: input.transactionId,
      customerId: input.customerId,
      customerName: customer?.name || 'Custom Account',
      amount: input.amount,
      timestamp: now,
      paymentMethod: input.transactionType,
      location: input.location,
      deviceInfo: input.deviceInfo,
      ipAddress: input.ipAddress,
      merchantCategory: input.merchantCategory,
      status,
      riskScore: result.riskScore,
      previousHistory: input.previousHistory,
      flaggedReason: result.reasons[0]?.explanation,
    };

    setTransactions((prev) => [newTx, ...prev.filter((t) => t.id !== input.transactionId)]);

    if (status !== 'Legitimate') {
      const newAlert: FraudAlert = {
        id: `ALT-${Math.floor(4200 + Math.random() * 700)}`,
        transactionId: input.transactionId,
        customerId: input.customerId,
        customerName: customer?.name || 'Custom Account',
        amount: input.amount,
        paymentMethod: input.transactionType,
        riskScore: result.riskScore,
        reason: result.summary,
        timestamp: now,
        severity:
          result.riskLevel === 'CRITICAL'
            ? 'Critical'
            : result.riskLevel === 'HIGH'
              ? 'High'
              : 'Medium',
        status: 'New',
        location: input.location,
      };
      setAlerts((prev) => [newAlert, ...prev]);
    }
  };

  const activeNavMeta = NAV_ITEMS.find((item) => item.id === activeSection) || NAV_ITEMS[0];
  const openAlertsCount = alerts.filter(
    (a) => a.status === 'New' || a.status === 'Investigating'
  ).length;

  return (
    <div className="min-h-screen flex bg-[#F4F6FA] text-slate-900">
      {/* Desktop Sidebar (Dark Navy) */}
      <aside
        className={`hidden lg:flex flex-col bg-navy-900 text-white border-r border-navy-800 shrink-0 transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-navy-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap truncate">
                FraudShield AI
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors shrink-0"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed && (
                    <span className="whitespace-nowrap truncate">{item.label}</span>
                  )}
                </div>
                {!sidebarCollapsed && item.id === 'alerts' && openAlertsCount > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-red-300 tabular-nums shrink-0">
                    {openAlertsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-navy-800">
          <div className={`rounded-lg bg-navy-850 border border-navy-800 p-3 ${sidebarCollapsed ? 'flex justify-center' : ''}`}>
            {sidebarCollapsed ? (
              <Activity className="w-4 h-4 text-blue-400" aria-hidden="true" />
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200">Simulation Portal</span>
                  <span className="font-mono text-[11px] text-slate-400">Demo</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Fictional accounts &amp; simulated alerts.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTransactions(INITIAL_TRANSACTIONS);
                    setAlerts(INITIAL_ALERTS);
                    localStorage.removeItem(STORAGE_KEY_TX);
                    localStorage.removeItem(STORAGE_KEY_ALERTS);
                  }}
                  className="text-[11px] font-medium text-blue-400 hover:text-blue-300"
                >
                  Reset demo dataset
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-navy-950/70 flex"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-72 bg-navy-900 text-white h-full flex flex-col border-r border-navy-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-navy-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-white" aria-hidden="true" />
                </div>
                <span className="font-display font-bold text-base text-white">FraudShield AI</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'alerts' && openAlertsCount > 0 && (
                      <span className="font-mono text-xs text-red-300 tabular-nums">
                        {openAlertsCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Contextual Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="hidden sm:inline">FraudShield AI</span>
                <span className="hidden sm:inline" aria-hidden="true">/</span>
                <span className="font-semibold text-slate-900 truncate">{activeNavMeta.label}</span>
              </div>
              <p className="text-xs text-slate-500 truncate hidden sm:block">
                {activeNavMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('detection')}
              className="px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              Analyze Transaction
            </button>
          </div>
        </header>

        {/* Active Section Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeSection === 'dashboard' && (
                <DashboardOverview
                  transactions={transactions}
                  alerts={alerts}
                  isLiveStreaming={isLiveStreaming}
                  onToggleStreaming={() => setIsLiveStreaming((s) => !s)}
                  onSimulateOnce={triggerSimulatedEvent}
                  onNavigate={setActiveSection}
                  onInspectTransaction={handleInspectTransaction}
                />
              )}

              {activeSection === 'detection' && (
                <FraudDetectionEngine
                  customers={FICTIONAL_CUSTOMERS}
                  prefillInput={prefillInput}
                  onClearPrefill={() => setPrefillInput(null)}
                  onRecordAnalyzedTransaction={handleRecordAnalyzedTransaction}
                />
              )}

              {activeSection === 'alerts' && (
                <FraudAlertsPage
                  alerts={alerts}
                  onUpdateAlertStatus={handleUpdateAlertStatus}
                  onSimulateAlert={triggerSimulatedEvent}
                />
              )}

              {activeSection === 'transactions' && (
                <TransactionManagementPage
                  transactions={transactions}
                  onAnalyzeTransaction={handleInspectTransaction}
                />
              )}

              {activeSection === 'analytics' && (
                <AnalyticsReportsPage transactions={transactions} />
              )}

              {activeSection === 'customers' && (
                <CustomerRiskProfilePage
                  customers={FICTIONAL_CUSTOMERS}
                  transactions={transactions}
                  onRunCustomerCheck={handleRunCustomerCheck}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
