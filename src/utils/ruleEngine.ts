import { AnalysisInput, AnalysisReason, AnalysisResult, RiskLevel } from '../types/fraud';

const HIGH_RISK_LOCATIONS = [
  'lagos',
  'moscow',
  'bucharest',
  'unknown',
  'tor exit',
  'proxy',
  'offshore',
  'kiev',
  'caracas',
  'pyongyang',
];

const HIGH_RISK_MERCHANTS = [
  'crypto',
  'wire transfer',
  'gift card',
  'gambling',
  'forex',
  'luxury watches',
  'prepaid',
  'electronics',
];

export function classifyRiskLevel(score: number): RiskLevel {
  if (score >= 85) return 'CRITICAL';
  if (score >= 65) return 'HIGH';
  if (score >= 35) return 'MEDIUM';
  return 'LOW';
}

export function runDeterministicRuleEngine(input: AnalysisInput): AnalysisResult {
  let score = 6; // baseline transaction friction
  const reasons: AnalysisReason[] = [];

  let unusualAmount = false;
  let locationOrDeviceChange = false;
  let suspiciousFrequency = false;
  let unusualPattern = false;

  const avgBaseline = input.customerAverageAmount && input.customerAverageAmount > 0
    ? input.customerAverageAmount
    : 320;
  const amountRatio = input.amount / avgBaseline;

  // 1. Amount Anomaly Check
  if (amountRatio >= 6 || input.amount >= 7500) {
    unusualAmount = true;
    const pts = 32;
    score += pts;
    reasons.push({
      factor: 'Extreme Amount Deviation',
      severity: 'HIGH',
      points: pts,
      explanation: `Amount ($${input.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}) is ${amountRatio.toFixed(1)}x above customer baseline ($${avgBaseline.toFixed(0)}).`,
    });
  } else if (amountRatio >= 2.8 || input.amount >= 2500) {
    unusualAmount = true;
    const pts = 18;
    score += pts;
    reasons.push({
      factor: 'Elevated Transaction Amount',
      severity: 'MEDIUM',
      points: pts,
      explanation: `Amount exceeds typical ticket size by ${((amountRatio - 1) * 100).toFixed(0)}% compared to historical average.`,
    });
  }

  // 2. Location & IP Anomaly Check
  const locLower = (input.location || '').toLowerCase();
  const typicalLocLower = (input.customerTypicalLocation || '').toLowerCase();
  const ipLower = (input.ipAddress || '').toLowerCase();

  const isHighRiskGeo = HIGH_RISK_LOCATIONS.some((kw) => locLower.includes(kw));
  const isGeoMismatch =
    Boolean(typicalLocLower) &&
    Boolean(locLower) &&
    !locLower.includes(typicalLocLower.split(',')[0].trim());

  if (isHighRiskGeo) {
    locationOrDeviceChange = true;
    const pts = 26;
    score += pts;
    reasons.push({
      factor: 'High-Risk Geographic Corridor',
      severity: 'HIGH',
      points: pts,
      explanation: `Transaction originates from elevated-risk jurisdiction (${input.location}) outside standard cardholder corridor.`,
    });
  } else if (isGeoMismatch) {
    locationOrDeviceChange = true;
    const pts = 16;
    score += pts;
    reasons.push({
      factor: 'Unusual Geographic Location',
      severity: 'MEDIUM',
      points: pts,
      explanation: `Location "${input.location}" differs from customer's typical home region ("${input.customerTypicalLocation}").`,
    });
  }

  if (
    ipLower.startsWith('185.') ||
    ipLower.startsWith('45.') ||
    ipLower.startsWith('194.') ||
    ipLower.includes('vpn') ||
    ipLower.includes('tor')
  ) {
    locationOrDeviceChange = true;
    const pts = 14;
    score += pts;
    reasons.push({
      factor: 'Suspicious IP / Anonymizer Network',
      severity: 'MEDIUM',
      points: pts,
      explanation: `IP address (${input.ipAddress}) matches hosting, VPN, or non-residential ASN ranges.`,
    });
  }

  // 3. Device Fingerprint Change
  const devLower = (input.deviceInfo || '').toLowerCase();
  const knownDevLower = (input.customerKnownDevice || '').toLowerCase();
  const deviceMismatch =
    (Boolean(knownDevLower) && Boolean(devLower) && !devLower.includes(knownDevLower.split(' ')[0])) ||
    devLower.includes('new') ||
    devLower.includes('unknown') ||
    devLower.includes('emulator') ||
    devLower.includes('headless');

  if (deviceMismatch) {
    locationOrDeviceChange = true;
    const pts = devLower.includes('emulator') || devLower.includes('headless') ? 24 : 14;
    score += pts;
    reasons.push({
      factor: 'Unrecognized Device Signature',
      severity: pts >= 20 ? 'HIGH' : 'MEDIUM',
      points: pts,
      explanation: `Device "${input.deviceInfo}" does not match customer's enrolled trusted hardware (${input.customerKnownDevice || 'Registered Mobile'}).`,
    });
  }

  // 4. Velocity & Transaction Frequency
  const historyLower = (input.previousHistory || '').toLowerCase();
  const velocityKeywords = ['rapid', 'burst', 'multiple', 'consecutive', 'attempt', 'retry', 'velocity', 'minutes ago', '3 ', '4 ', '5 ', '6 '];
  const hasVelocitySignal = velocityKeywords.some((kw) => historyLower.includes(kw));

  if (hasVelocitySignal) {
    suspiciousFrequency = true;
    const pts = 20;
    score += pts;
    reasons.push({
      factor: 'Abnormal Transaction Velocity',
      severity: 'HIGH',
      points: pts,
      explanation: 'Recent account activity indicates rapid successive attempts or compressed burst frequency.',
    });
  }

  // 5. Time of Day & Merchant Pattern
  const timeMatch = input.transactionTime.match(/(\d{1,2}):(\d{2})/);
  if (timeMatch) {
    const hour = Number(timeMatch[1]);
    if (hour >= 0 && hour <= 4) {
      unusualPattern = true;
      const pts = 10;
      score += pts;
      reasons.push({
        factor: 'Off-Hours Activity Window',
        severity: 'LOW',
        points: pts,
        explanation: `Transaction executed at ${input.transactionTime}, outside normal daytime spending hours.`,
      });
    }
  }

  const merchantLower = (input.merchantCategory || '').toLowerCase();
  if (HIGH_RISK_MERCHANTS.some((m) => merchantLower.includes(m))) {
    unusualPattern = true;
    const pts = 14;
    score += pts;
    reasons.push({
      factor: 'Elevated-Risk Merchant Category',
      severity: 'MEDIUM',
      points: pts,
      explanation: `Merchant category "${input.merchantCategory}" carries higher chargeback and rapid-liquidation exposure.`,
    });
  }

  if (reasons.length === 0) {
    reasons.push({
      factor: 'Baseline Behavioral Alignment',
      severity: 'LOW',
      points: 6,
      explanation: 'Amount, device, location, and merchant category align with established customer spending patterns.',
    });
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const riskLevel = classifyRiskLevel(clampedScore);

  const recommendedActions: string[] = [];
  if (riskLevel === 'CRITICAL') {
    recommendedActions.push('Place immediate temporary authorization hold on instrument.');
    recommendedActions.push('Trigger out-of-band biometric or hardware token step-up verification.');
    recommendedActions.push('Escalate to Tier-2 Fraud Operations queue and lock password/UPI PIN changes.');
  } else if (riskLevel === 'HIGH') {
    recommendedActions.push('Require SMS / app push OTP step-up challenge before settlement.');
    recommendedActions.push('Throttle consecutive transactions for 30 minutes on this customer ID.');
    recommendedActions.push('Flag session IP and device fingerprint for analyst review.');
  } else if (riskLevel === 'MEDIUM') {
    recommendedActions.push('Allow with silent velocity monitoring over the next 2 hours.');
    recommendedActions.push('Send proactive cardholder push notification confirming transaction.');
  } else {
    recommendedActions.push('Approve transaction automatically under standard settlement policy.');
    recommendedActions.push('Log device and location telemetry to customer baseline profile.');
  }

  const summaryByLevel: Record<RiskLevel, string> = {
    CRITICAL: `Deterministic rule checks scored ${clampedScore}/100 due to compounded high-severity anomalies across amount, access context, or velocity.`,
    HIGH: `Rule-based audit scored ${clampedScore}/100 with multiple material deviations requiring step-up verification before clearance.`,
    MEDIUM: `Heuristic audit scored ${clampedScore}/100; minor contextual variances detected without conclusive fraud indicators.`,
    LOW: `Rule-based audit scored ${clampedScore}/100; transaction parameters sit within expected customer tolerances.`,
  };

  return {
    engineType: 'deterministic-rules',
    modelLabel: 'Deterministic Rule Engine (Transparent Heuristics)',
    riskScore: clampedScore,
    riskLevel,
    summary: summaryByLevel[riskLevel],
    anomalyFlags: {
      unusualAmount,
      locationOrDeviceChange,
      suspiciousFrequency,
      unusualPattern,
    },
    reasons,
    recommendedActions,
    analyzedAt: new Date().toISOString(),
  };
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number): string => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
