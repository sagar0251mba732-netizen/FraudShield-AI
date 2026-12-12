import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Info,
  Loader2,
  PlusCircle,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AnalysisInput,
  AnalysisResult,
  CustomerProfile,
  PaymentMethod,
  RiskLevel,
} from '../types/fraud';
import { runDeterministicRuleEngine } from '../utils/ruleEngine';
import { RiskLevelLabel } from './StatusBadge';

interface FraudDetectionEngineProps {
  customers: CustomerProfile[];
  prefillInput: AnalysisInput | null;
  onClearPrefill: () => void;
  onRecordAnalyzedTransaction: (input: AnalysisInput, result: AnalysisResult) => void;
}

const PRESETS: Array<{ label: string; data: AnalysisInput }> = [
  {
    label: 'Normal Retail Purchase',
    data: {
      transactionId: 'TXN-905101',
      customerId: 'CUST-31055',
      amount: 128.5,
      transactionType: 'Debit Card',
      location: 'Austin, US',
      deviceInfo: 'iPhone 15 (iOS 18)',
      ipAddress: '70.114.22.108',
      transactionTime: '14:25',
      previousHistory: 'Consistent weekly grocery and retail activity in Austin.',
      merchantCategory: 'Grocery & Supermarkets',
    },
  },
  {
    label: 'High-Value Overseas Card Spike',
    data: {
      transactionId: 'TXN-905102',
      customerId: 'CUST-88412',
      amount: 5840.0,
      transactionType: 'Credit Card',
      location: 'Lagos, NG',
      deviceInfo: 'New Windows 11 · Firefox',
      ipAddress: '45.142.182.19',
      transactionTime: '02:40',
      previousHistory: '2 declined card-not-present attempts within 12 minutes.',
      merchantCategory: 'Luxury Watches',
    },
  },
  {
    label: 'Rapid Velocity UPI Takeover',
    data: {
      transactionId: 'TXN-905103',
      customerId: 'CUST-72019',
      amount: 4200.0,
      transactionType: 'UPI',
      location: 'Bucharest, RO',
      deviceInfo: 'Unknown Android Emulator',
      ipAddress: '185.220.101.44',
      transactionTime: '03:15',
      previousHistory: '4 rapid UPI PIN retries and multiple consecutive transfer bursts.',
      merchantCategory: 'Crypto Exchange',
    },
  },
];

const RiskMeterGauge: React.FC<{ score: number; level: RiskLevel }> = ({ score, level }) => {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 84;
  const circumference = Math.PI * radius; // semi-circle arc length
  const filledLen = (clamped / 100) * circumference;

  const colorMap: Record<RiskLevel, string> = {
    LOW: '#16A34A',
    MEDIUM: '#D97706',
    HIGH: '#EA580C',
    CRITICAL: '#DC2626',
  };

  const trackColor = colorMap[level];

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-56 h-32 flex items-end justify-center">
        <svg viewBox="0 0 210 118" className="w-full h-full overflow-visible" role="img" aria-label={`Fraud risk score ${clamped} out of 100`}>
          {/* Background semi-circle */}
          <path
            d="M 21 102 A 84 84 0 0 1 189 102"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={16}
            strokeLinecap="round"
          />
          {/* Progress arc */}
          <path
            d="M 21 102 A 84 84 0 0 1 189 102"
            fill="none"
            stroke={trackColor}
            strokeWidth={16}
            strokeLinecap="round"
            strokeDasharray={`${filledLen} ${circumference}`}
            className="transition-all duration-500 ease-out"
          />
          <text x="18" y="116" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">0</text>
          <text x="105" y="12" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">50</text>
          <text x="192" y="116" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">100</text>
        </svg>

        <div className="absolute bottom-2 flex flex-col items-center">
          <span className="text-3xl font-bold font-display text-slate-900 tabular-nums leading-none">
            {clamped}
          </span>
          <span className="text-[11px] font-mono text-slate-500 mt-1">RISK SCORE / 100</span>
        </div>
      </div>

      <div className="mt-2">
        <RiskLevelLabel level={level} />
      </div>
    </div>
  );
};

export const FraudDetectionEngine: React.FC<FraudDetectionEngineProps> = ({
  customers,
  prefillInput,
  onClearPrefill,
  onRecordAnalyzedTransaction,
}) => {
  const [form, setForm] = useState<AnalysisInput>({
    ...PRESETS[1].data,
  });
  const [engineMode, setEngineMode] = useState<'gemini' | 'rules'>('gemini');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [ruleBaseline, setRuleBaseline] = useState<AnalysisResult | null>(null);
  const [recordedTxId, setRecordedTxId] = useState<string | null>(null);

  useEffect(() => {
    if (prefillInput) {
      setForm(prefillInput);
      setResult(null);
      setRuleBaseline(null);
      setErrorMsg(null);
      setRecordedTxId(null);
      onClearPrefill();
    }
  }, [prefillInput, onClearPrefill]);

  const matchedCustomer = customers.find((c) => c.id === form.customerId);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setRecordedTxId(null);

    const enrichedInput: AnalysisInput = {
      ...form,
      customerAverageAmount: matchedCustomer?.averageAmount,
      customerTypicalLocation: matchedCustomer?.typicalLocation,
      customerKnownDevice: matchedCustomer?.knownDevice,
    };

    const deterministic = runDeterministicRuleEngine(enrichedInput);
    setRuleBaseline(deterministic);

    if (engineMode === 'rules') {
      setResult(deterministic);
      return;
    }

    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enrichedInput),
      });
      const payload = await response.json();

      if (!response.ok) {
        setErrorMsg(
          payload.error ||
            'Gemini AI analysis request failed. You can inspect the Deterministic Rule Engine tab or verify your server API key.'
        );
        setResult(null);
        return;
      }

      setResult({
        ...payload,
        analyzedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? `Network error contacting analysis API: ${err.message}`
          : 'Unable to reach /api/analyze-transaction.'
      );
      setResult(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveToLedger = () => {
    if (!result) return;
    onRecordAnalyzedTransaction(form, result);
    setRecordedTxId(form.transactionId);
  };

  return (
    <div className="space-y-6">
      {/* Transparency & Methodology Banner */}
      <div className="rounded-xl bg-navy-900 text-white border border-navy-800 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            <span className="font-semibold text-white">Model &amp; Heuristic Transparency: </span>
            This module offers two distinct evaluation modes: <strong className="text-white">Gemini Contextual AI</strong> (live LLM reasoning via server-side API) and <strong className="text-white">Deterministic Rule Engine</strong> (transparent point-weighted heuristics). Neither mode represents a supervised machine-learning model trained on proprietary card-network weights.
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-navy-950 border border-navy-800 shrink-0 self-start md:self-center">
          <button
            type="button"
            onClick={() => {
              setEngineMode('gemini');
              setErrorMsg(null);
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              engineMode === 'gemini'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Gemini AI + Rules
          </button>
          <button
            type="button"
            onClick={() => {
              setEngineMode('rules');
              setErrorMsg(null);
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              engineMode === 'rules'
                ? 'bg-purple-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Rule Engine Only
          </button>
        </div>
      </div>

      {/* Main Two-Column Engine Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Transaction Input Form */}
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Transaction Telemetry Input</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Enter payment metadata or load a test scenario below
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setForm({
                  ...PRESETS[0].data,
                  transactionId: `TXN-${Math.floor(905200 + Math.random() * 800)}`,
                });
                setResult(null);
                setRuleBaseline(null);
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Form</span>
            </button>
          </div>

          {/* Preset Scenario Quick-Fill Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">Scenarios:</span>
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setForm({
                    ...preset.data,
                    transactionId: `TXN-${Math.floor(905200 + Math.random() * 800)}`,
                  });
                  setErrorMsg(null);
                  setRecordedTxId(null);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-id" className="block text-xs font-medium text-slate-700 mb-1.5">
                Transaction ID
              </label>
              <input
                id="tx-id"
                type="text"
                required
                value={form.transactionId}
                onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="cust-id" className="block text-xs font-medium text-slate-700 mb-1.5">
                Customer ID
              </label>
              <input
                id="cust-id"
                list="customer-id-options"
                required
                value={form.customerId}
                onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
              <datalist id="customer-id-options">
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · Avg ${c.averageAmount} · {c.typicalLocation}
                  </option>
                ))}
              </datalist>
              {matchedCustomer && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Profile: {matchedCustomer.name} · Avg ${matchedCustomer.averageAmount} · {matchedCustomer.typicalLocation}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="tx-amount" className="block text-xs font-medium text-slate-700 mb-1.5">
                Transaction Amount (USD)
              </label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="tx-type" className="block text-xs font-medium text-slate-700 mb-1.5">
                Transaction Type
              </label>
              <select
                id="tx-type"
                value={form.transactionType}
                onChange={(e) =>
                  setForm({ ...form, transactionType: e.target.value as PaymentMethod })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              >
                <option value="UPI">UPI</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Debit Card">Debit Card</option>
                <option value="Net Banking">Net Banking</option>
              </select>
            </div>

            <div>
              <label htmlFor="tx-location" className="block text-xs font-medium text-slate-700 mb-1.5">
                Transaction Location
              </label>
              <input
                id="tx-location"
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="City, Country"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="tx-device" className="block text-xs font-medium text-slate-700 mb-1.5">
                Device Information
              </label>
              <input
                id="tx-device"
                type="text"
                required
                value={form.deviceInfo}
                onChange={(e) => setForm({ ...form, deviceInfo: e.target.value })}
                placeholder="e.g. iPhone 16 Pro (iOS 19)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="tx-ip" className="block text-xs font-medium text-slate-700 mb-1.5">
                IP Address
              </label>
              <input
                id="tx-ip"
                type="text"
                required
                value={form.ipAddress}
                onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                placeholder="e.g. 185.220.101.44"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="tx-time" className="block text-xs font-medium text-slate-700 mb-1.5">
                Transaction Time (24h)
              </label>
              <input
                id="tx-time"
                type="text"
                required
                value={form.transactionTime}
                onChange={(e) => setForm({ ...form, transactionTime: e.target.value })}
                placeholder="HH:MM (e.g. 02:40)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="tx-merchant" className="block text-xs font-medium text-slate-700 mb-1.5">
                Merchant Category
              </label>
              <input
                id="tx-merchant"
                type="text"
                required
                value={form.merchantCategory}
                onChange={(e) => setForm({ ...form, merchantCategory: e.target.value })}
                placeholder="e.g. Crypto Exchange, Electronics, Grocery"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="tx-history" className="block text-xs font-medium text-slate-700 mb-1.5">
                Previous Transaction History &amp; Velocity Notes
              </label>
              <textarea
                id="tx-history"
                rows={3}
                value={form.previousHistory}
                onChange={(e) => setForm({ ...form, previousHistory: e.target.value })}
                placeholder="Describe recent velocity, declined attempts, or spending baseline..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Active Engine: <strong className="text-slate-700">{engineMode === 'gemini' ? 'Gemini Contextual AI' : 'Deterministic Rules'}</strong>
            </span>
            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-sm font-semibold text-white transition-colors whitespace-nowrap"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Analyzing Transaction...</span>
                </>
              ) : (
                <>
                  <Cpu className="w-4 h-4" aria-hidden="true" />
                  <span>Analyze Transaction</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right: Risk Output & Explanation Panel */}
        <div className="lg:col-span-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Gemini AI Analysis Error</p>
                  <p className="text-xs mt-1 text-red-700">{errorMsg}</p>
                </div>
              </div>
              {ruleBaseline && (
                <div className="pt-2 border-t border-red-200 flex items-center justify-between">
                  <span className="text-xs text-red-700">
                    Want to test without the Gemini API?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEngineMode('rules');
                      setErrorMsg(null);
                      setResult(ruleBaseline);
                    }}
                    className="px-3 py-1 rounded-md bg-white border border-red-300 text-xs font-medium text-red-800 hover:bg-red-100 whitespace-nowrap"
                  >
                    Use Rule Engine Instead
                  </button>
                </div>
              )}
            </div>
          )}

          {!result && !isAnalyzing && !errorMsg && (
            <div className="rounded-xl bg-white border border-slate-200 p-8 text-center">
              <SlidersHorizontal className="w-8 h-8 text-slate-400 mx-auto mb-3" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900">Awaiting Transaction Evaluation</h3>
              <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
                Select a preset scenario or enter custom telemetry on the left, then click <strong className="text-slate-700">Analyze Transaction</strong> to compute the 0–100 risk gauge, anomaly flags, and recommended preventive controls.
              </p>
            </div>
          )}

          {isAnalyzing && (
            <div className="rounded-xl bg-white border border-slate-200 p-8 text-center">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900">Evaluating Risk Vectors</h3>
              <p className="text-xs text-slate-500 mt-1">
                Checking amount deviation, geo/IP anomalies, device changes, and velocity patterns...
              </p>
            </div>
          )}

          {result && !isAnalyzing && (
            <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[11px] font-mono text-slate-500">{result.modelLabel}</span>
                  <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                    Risk Assessment · <span className="font-mono">{form.transactionId}</span>
                  </h3>
                </div>
                {recordedTxId === form.transactionId ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Recorded</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveToLedger}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                    <span>Record to Ledger</span>
                  </button>
                )}
              </div>

              {/* Risk Meter Visual */}
              <div className="py-2 flex flex-col items-center border-b border-slate-100 pb-5">
                <RiskMeterGauge score={result.riskScore} level={result.riskLevel} />
                <p className="mt-3 text-xs text-slate-600 text-center leading-relaxed max-w-md">
                  {result.summary}
                </p>
                {ruleBaseline && result.engineType === 'gemini-contextual-ai' && (
                  <p className="mt-2 text-[11px] font-mono text-slate-500">
                    Deterministic Rule Baseline Comparison: {ruleBaseline.riskScore}/100 ({ruleBaseline.riskLevel})
                  </p>
                )}
              </div>

              {/* Four Key Anomaly Detection Flags */}
              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2.5">Signal Screening Matrix</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { key: 'Unusual Amount', active: result.anomalyFlags.unusualAmount },
                    { key: 'Location / Device Change', active: result.anomalyFlags.locationOrDeviceChange },
                    { key: 'Suspicious Frequency', active: result.anomalyFlags.suspiciousFrequency },
                    { key: 'Unusual Pattern', active: result.anomalyFlags.unusualPattern },
                  ].map((flag) => (
                    <div
                      key={flag.key}
                      className={`rounded-lg border px-3 py-2 flex items-center justify-between ${
                        flag.active
                          ? 'border-red-200 bg-red-50/70 text-red-800'
                          : 'border-slate-200 bg-slate-50/60 text-slate-600'
                      }`}
                    >
                      <span className="font-medium truncate mr-2">{flag.key}</span>
                      <span className="font-mono text-[11px] font-semibold shrink-0">
                        {flag.active ? 'FLAGGED' : 'CLEAR'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Risk Reasons Breakdown */}
              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2.5">Classification Reasons</h4>
                <div className="space-y-2.5">
                  {result.reasons.map((r, idx) => (
                    <div
                      key={`${r.factor}-${idx}`}
                      className="rounded-lg border border-slate-200 p-3 bg-slate-50/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">{r.factor}</span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {r.severity}
                          {typeof r.points === 'number' ? ` · +${r.points} pts` : ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {r.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Preventive Actions */}
              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2">Recommended Preventive Actions</h4>
                <ul className="space-y-2">
                  {result.recommendedActions.map((action, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
