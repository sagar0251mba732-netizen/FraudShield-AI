import React, { useState } from 'react';
import { DailyVolumePoint, MonthlyStat, WeeklyTrendPoint } from '../types/fraud';

export const DailyVolumeChart: React.FC<{ data: DailyVolumePoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(...data.map((d) => d.legitimate + d.flagged), 100);
  const chartHeight = 200;
  const chartWidth = 560;
  const padLeft = 44;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 30;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;
  const slotW = plotW / data.length;
  const barW = Math.min(34, slotW * 0.56);

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        className="w-full h-56 overflow-visible"
        role="img"
        aria-label="Daily transaction volume bar chart"
      >
        {ticks.map((t) => {
          const y = padTop + plotH * (1 - t);
          const val = Math.round(maxVal * t);
          return (
            <g key={t}>
              <line
                x1={padLeft}
                x2={chartWidth - padRight}
                y1={y}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray={t === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
              </text>
            </g>
          );
        })}

        {data.map((point, idx) => {
          const x = padLeft + idx * slotW + (slotW - barW) / 2;
          const total = point.legitimate + point.flagged;
          const totalH = (total / maxVal) * plotH;
          const flaggedH = Math.max(4, (point.flagged / maxVal) * plotH);
          const legitH = Math.max(0, totalH - flaggedH);
          const legitY = padTop + plotH - legitH;
          const flaggedY = legitY - flaggedH;
          const isHovered = hoveredIdx === idx;

          return (
            <g
              key={point.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={padLeft + idx * slotW}
                y={padTop}
                width={slotW}
                height={plotH}
                fill={isHovered ? 'rgba(37, 99, 235, 0.04)' : 'transparent'}
                rx={4}
              />
              <rect
                x={x}
                y={legitY}
                width={barW}
                height={legitH}
                rx={3}
                fill={isHovered ? '#1D4ED8' : '#2563EB'}
                className="transition-colors duration-150"
              />
              <rect
                x={x}
                y={flaggedY}
                width={barW}
                height={flaggedH}
                rx={2}
                fill="#DC2626"
              />
              <text
                x={x + barW / 2}
                y={chartHeight - 8}
                textAnchor="middle"
                className={`text-[11px] font-mono ${isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'}`}
              >
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <span className="font-semibold text-slate-900">{data[hoveredIdx].label}</span>
          <div className="flex items-center gap-4 font-mono tabular-nums">
            <span className="text-blue-700">
              Legitimate: {data[hoveredIdx].legitimate.toLocaleString()}
            </span>
            <span className="text-red-700">
              Flagged: {data[hoveredIdx].flagged.toLocaleString()}
            </span>
            <span className="text-slate-600">
              Volume: ${data[hoveredIdx].totalAmount.toLocaleString()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export const FraudSplitDonutChart: React.FC<{
  legitimateCount: number;
  suspiciousCount: number;
  fraudulentCount: number;
}> = ({ legitimateCount, suspiciousCount, fraudulentCount }) => {
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);
  const total = Math.max(1, legitimateCount + suspiciousCount + fraudulentCount);
  const radius = 64;
  const stroke = 18;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    {
      key: 'Legitimate',
      count: legitimateCount,
      pct: (legitimateCount / total) * 100,
      color: '#2563EB',
    },
    {
      key: 'Suspicious',
      count: suspiciousCount,
      pct: (suspiciousCount / total) * 100,
      color: '#7C3AED',
    },
    {
      key: 'Fraudulent',
      count: fraudulentCount,
      pct: (fraudulentCount / total) * 100,
      color: '#DC2626',
    },
  ];

  let cumulativeOffset = 0;
  const activeItem = segments.find((s) => s.key === hoveredSegment);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 164 164" className="w-full h-full -rotate-90" role="img" aria-label="Transaction classification distribution">
          <circle
            cx={82}
            cy={82}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={stroke}
          />
          {segments.map((seg) => {
            const segLen = (seg.count / total) * circumference;
            const dashArray = `${segLen} ${circumference - segLen}`;
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += segLen;
            const isHovered = hoveredSegment === seg.key;
            return (
              <circle
                key={seg.key}
                cx={82}
                cy={82}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? stroke + 4 : stroke}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                onMouseEnter={() => setHoveredSegment(seg.key)}
                onMouseLeave={() => setHoveredSegment(null)}
                className="cursor-pointer transition-all duration-150"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-xl font-bold font-display text-slate-900 tabular-nums">
            {activeItem ? `${activeItem.pct.toFixed(1)}%` : total.toLocaleString()}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {activeItem ? activeItem.key : 'Total Monitored'}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-3">
        {segments.map((seg) => (
          <div
            key={seg.key}
            onMouseEnter={() => setHoveredSegment(seg.key)}
            onMouseLeave={() => setHoveredSegment(null)}
            className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-none cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: seg.color }}
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-slate-700">{seg.key}</span>
            </div>
            <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
              <span className="font-semibold text-slate-900">{seg.count.toLocaleString()}</span>
              <span className="text-slate-500 w-12 text-right">{seg.pct.toFixed(1)}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const WeeklyTrendChart: React.FC<{ data: WeeklyTrendPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const width = 560;
  const height = 200;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxY = Math.max(...data.map((d) => Math.max(d.suspiciousAlerts, d.detectedFraud)), 50);

  const buildPath = (accessor: (d: WeeklyTrendPoint) => number) =>
    data
      .map((d, i) => {
        const x = padL + (i / Math.max(1, data.length - 1)) * plotW;
        const y = padT + plotH - (accessor(d) / maxY) * plotH;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');

  const alertsPath = buildPath((d) => d.suspiciousAlerts);
  const fraudPath = buildPath((d) => d.detectedFraud);
  const fpPath = buildPath((d) => d.falsePositives);

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible" role="img" aria-label="Weekly fraud detection trend">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray={t === 0 ? undefined : '3 3'}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {Math.round(maxY * t)}
              </text>
            </g>
          );
        })}

        <path d={alertsPath} fill="none" stroke="#7C3AED" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" />
        <path d={fraudPath} fill="none" stroke="#DC2626" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" />
        <path d={fpPath} fill="none" stroke="#2563EB" strokeWidth={1.75} strokeDasharray="4 4" strokeLinecap="round" />

        {data.map((d, i) => {
          const x = padL + (i / Math.max(1, data.length - 1)) * plotW;
          const yAlerts = padT + plotH - (d.suspiciousAlerts / maxY) * plotH;
          const yFraud = padT + plotH - (d.detectedFraud / maxY) * plotH;
          const isHovered = hoveredIdx === i;
          return (
            <g
              key={d.week}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {isHovered && (
                <line x1={x} x2={x} y1={padT} y2={padT + plotH} stroke="#CBD5E1" strokeWidth={1} />
              )}
              <circle cx={x} cy={yAlerts} r={isHovered ? 5 : 3.5} fill="#7C3AED" stroke="#FFFFFF" strokeWidth={1.5} />
              <circle cx={x} cy={yFraud} r={isHovered ? 5 : 3.5} fill="#DC2626" stroke="#FFFFFF" strokeWidth={1.5} />
              <text
                x={x}
                y={height - 8}
                textAnchor="middle"
                className={`text-[11px] font-mono ${isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'}`}
              >
                {d.week}
              </text>
              <rect x={x - 24} y={padT} width={48} height={plotH} fill="transparent" />
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-purple-600 inline-block" /> Suspicious Alerts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-red-600 inline-block" /> Confirmed Fraud
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-blue-600 inline-block" /> False Positives
          </span>
        </div>

        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="font-mono tabular-nums text-slate-800 bg-slate-100 px-2.5 py-1 rounded">
            {data[hoveredIdx].week}: {data[hoveredIdx].suspiciousAlerts} alerts · {data[hoveredIdx].detectedFraud} fraud · {data[hoveredIdx].falsePositives} FP
          </div>
        )}
      </div>
    </div>
  );
};

export const MonthlyFraudChart: React.FC<{ data: MonthlyStat[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxBlocked = Math.max(...data.map((d) => d.blockedAmount), 100000);
  const width = 560;
  const height = 210;
  const padL = 52;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const slotW = plotW / data.length;
  const barW = Math.min(42, slotW * 0.56);

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible" role="img" aria-label="Monthly blocked fraud amount trend">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} x2={width - padR} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray={t === 0 ? undefined : '3 3'} />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-mono tabular-nums">
                ${Math.round((maxBlocked * t) / 1000)}k
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const x = padL + idx * slotW + (slotW - barW) / 2;
          const h = (d.blockedAmount / maxBlocked) * plotH;
          const y = padT + plotH - h;
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={d.month}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={4}
                fill={isHovered ? '#0B132B' : '#1E3A8A'}
                className="transition-colors duration-150"
              />
              <text
                x={x + barW / 2}
                y={height - 8}
                textAnchor="middle"
                className="fill-slate-500 text-[11px] font-mono"
              >
                {d.month.split(' ')[0]}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 font-mono tabular-nums">
          <span className="font-sans font-semibold text-slate-900">{data[hoveredIdx].month}</span>
          <span>Fraud Cases: {data[hoveredIdx].fraudCases}</span>
          <span>Est. Blocked: ${data[hoveredIdx].blockedAmount.toLocaleString()}</span>
          <span>Demo Accuracy: {data[hoveredIdx].detectionRateDemo}%</span>
        </div>
      )}
    </div>
  );
};
