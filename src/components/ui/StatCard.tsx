import React from 'react';

type StatTone = 'blue' | 'navy' | 'purple' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate';

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  subtext?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: StatTone;
  onClick?: () => void;
  className?: string;
}

const TONE_MAP: Record<StatTone, { iconBox: string; accent: string }> = {
  blue: {
    iconBox: 'bg-blue-50 text-blue-600 border-blue-100',
    accent: 'hover:border-blue-300',
  },
  navy: {
    iconBox: 'bg-[#0B1528] text-blue-200 border-[#1E2E4D]',
    accent: 'hover:border-slate-400',
  },
  purple: {
    iconBox: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    accent: 'hover:border-indigo-300',
  },
  cyan: {
    iconBox: 'bg-cyan-50 text-cyan-700 border-cyan-100',
    accent: 'hover:border-cyan-300',
  },
  emerald: {
    iconBox: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    accent: 'hover:border-emerald-300',
  },
  amber: {
    iconBox: 'bg-amber-50 text-amber-600 border-amber-100',
    accent: 'hover:border-amber-300',
  },
  rose: {
    iconBox: 'bg-rose-50 text-rose-600 border-rose-100',
    accent: 'hover:border-rose-300',
  },
  slate: {
    iconBox: 'bg-slate-100 text-slate-600 border-slate-200',
    accent: 'hover:border-slate-300',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtext,
  icon,
  tone = 'blue',
  onClick,
  className = '',
}) => {
  const palette = TONE_MAP[tone] || TONE_MAP.blue;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left bg-white border border-slate-200 rounded-2xl p-4 shadow-xs transition-all ${
        onClick ? `cursor-pointer ${palette.accent} hover:shadow-sm` : ''
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        {icon && (
          <div
            className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${palette.iconBox}`}
          >
            {icon}
          </div>
        )}
      </div>
      <div className="mt-2 text-2xl font-extrabold text-[#0B1528] tabular-nums tracking-tight">
        {value}
      </div>
      {subtext && <div className="mt-1 text-[11px] text-slate-500 truncate">{subtext}</div>}
    </Wrapper>
  );
};
