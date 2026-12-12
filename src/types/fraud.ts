export type PaymentMethod = 'UPI' | 'Credit Card' | 'Debit Card' | 'Net Banking';

export type TransactionStatus = 'Legitimate' | 'Suspicious' | 'Fraudulent';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type AlertStatus = 'New' | 'Investigating' | 'Resolved' | 'Dismissed';

export type AlertSeverity = 'Medium' | 'High' | 'Critical';

export interface TransactionRecord {
  id: string;
  customerId: string;
  customerName: string;
  amount: number;
  timestamp: string; // ISO string
  paymentMethod: PaymentMethod;
  location: string;
  deviceInfo: string;
  ipAddress: string;
  merchantCategory: string;
  status: TransactionStatus;
  riskScore: number;
  previousHistory: string;
  flaggedReason?: string;
}

export interface FraudAlert {
  id: string;
  transactionId: string;
  customerId: string;
  customerName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  riskScore: number;
  reason: string;
  timestamp: string; // ISO string
  severity: AlertSeverity;
  status: AlertStatus;
  location: string;
  assignedNote?: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  segment: 'Retail Banking' | 'Private Wealth' | 'Commercial SME';
  totalTransactions: number;
  averageAmount: number;
  typicalLocation: string;
  knownDevice: string;
  riskRating: RiskLevel;
  flaggedCount: number;
  lastActivity: string;
  accountAgeMonths: number;
}

export interface AnalysisInput {
  transactionId: string;
  customerId: string;
  amount: number;
  transactionType: PaymentMethod;
  location: string;
  deviceInfo: string;
  ipAddress: string;
  transactionTime: string;
  previousHistory: string;
  merchantCategory: string;
  customerAverageAmount?: number;
  customerTypicalLocation?: string;
  customerKnownDevice?: string;
}

export interface AnalysisReason {
  factor: string;
  severity: string;
  explanation: string;
  points?: number;
}

export interface AnalysisResult {
  engineType: 'gemini-contextual-ai' | 'deterministic-rules';
  modelLabel: string;
  riskScore: number;
  riskLevel: RiskLevel;
  summary: string;
  anomalyFlags: {
    unusualAmount: boolean;
    locationOrDeviceChange: boolean;
    suspiciousFrequency: boolean;
    unusualPattern: boolean;
  };
  reasons: AnalysisReason[];
  recommendedActions: string[];
  analyzedAt?: string;
}

export interface DailyVolumePoint {
  label: string;
  legitimate: number;
  flagged: number;
  totalAmount: number;
}

export interface WeeklyTrendPoint {
  week: string;
  detectedFraud: number;
  suspiciousAlerts: number;
  falsePositives: number;
}

export interface MonthlyStat {
  month: string;
  totalVolume: number;
  fraudCases: number;
  blockedAmount: number;
  detectionRateDemo: number;
}

export interface FraudPatternStat {
  pattern: string;
  cases: number;
  sharePct: number;
  avgLossPrevented: number;
}

export interface LocationRiskStat {
  location: string;
  flaggedTx: number;
  fraudRatePct: number;
  blockedAmount: number;
}

export type AppSection =
  | 'dashboard'
  | 'detection'
  | 'alerts'
  | 'transactions'
  | 'analytics'
  | 'customers';
