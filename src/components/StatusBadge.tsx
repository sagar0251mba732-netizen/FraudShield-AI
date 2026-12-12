import React from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Clock, Eye, ShieldAlert } from 'lucide-react';
import { AlertSeverity, AlertStatus, RiskLevel, TransactionStatus } from '../types/fraud';

export const TransactionStatusLabel: React.FC<{ status: TransactionStatus }> = ({ status }) => {
  if (status === 'Legitimate') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
        <span>Legitimate</span>
      </span>
    );
  }
  if (status === 'Suspicious') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
        <span>Suspicious</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
      <AlertOctagon className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
      <span>Fraudulent</span>
    </span>
  );
};

export const RiskLevelLabel: React.FC<{ level: RiskLevel }> = ({ level }) => {
  const styles: Record<RiskLevel, { text: string; iconColor: string; label: string }> = {
    LOW: { text: 'text-emerald-700', iconColor: 'text-emerald-600', label: 'LOW RISK' },
    MEDIUM: { text: 'text-amber-700', iconColor: 'text-amber-600', label: 'MEDIUM RISK' },
    HIGH: { text: 'text-orange-700', iconColor: 'text-orange-600', label: 'HIGH RISK' },
    CRITICAL: { text: 'text-red-700', iconColor: 'text-red-600', label: 'CRITICAL RISK' },
  };
  const cfg = styles[level];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide whitespace-nowrap ${cfg.text}`}>
      <ShieldAlert className={`w-3.5 h-3.5 shrink-0 ${cfg.iconColor}`} aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
};

export const AlertSeverityLabel: React.FC<{ severity: AlertSeverity }> = ({ severity }) => {
  if (severity === 'Critical') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
        <AlertOctagon className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
        <span>Critical</span>
      </span>
    );
  }
  if (severity === 'High') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 text-orange-600 shrink-0" aria-hidden="true" />
        <span>High</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
      <span>Medium</span>
    </span>
  );
};

export const AlertStatusLabel: React.FC<{ status: AlertStatus }> = ({ status }) => {
  if (status === 'New') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" aria-hidden="true" />
        <span>New</span>
      </span>
    );
  }
  if (status === 'Investigating') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 whitespace-nowrap">
        <Eye className="w-3.5 h-3.5 text-purple-600 shrink-0" aria-hidden="true" />
        <span>Investigating</span>
      </span>
    );
  }
  if (status === 'Resolved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
        <span>Resolved</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
      <span>Dismissed</span>
    </span>
  );
};
