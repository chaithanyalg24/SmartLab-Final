import React from 'react';

export type StatusKind =
  | 'active'
  | 'idle'
  | 'disconnected'
  | 'submitted'
  | 'compiling'
  | 'typing'
  | 'ongoing'
  | 'scheduled'
  | 'completed'
  | 'success'
  | 'info'
  | 'warning'
  | 'error'
  | 'danger'
  | 'pending'
  | 'approved'
  | 'rejected';

interface StatusBadgeProps {
  status: StatusKind;
  label?: string;
  className?: string;
  pulse?: boolean;
}

const STATUS_STYLE: Record<
  StatusKind,
  { container: string; dot: string; defaultLabel: string; pulse?: boolean }
> = {
  active: {
    container: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    defaultLabel: 'Active',
    pulse: true,
  },
  typing: {
    container: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    defaultLabel: 'Typing',
    pulse: true,
  },
  compiling: {
    container: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    dot: 'bg-cyan-500',
    defaultLabel: 'Compiling',
    pulse: true,
  },
  ongoing: {
    container: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    defaultLabel: 'Ongoing',
    pulse: true,
  },
  submitted: {
    container: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-600',
    defaultLabel: 'Submitted',
  },
  completed: {
    container: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-600',
    defaultLabel: 'Completed',
  },
  success: {
    container: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-600',
    defaultLabel: 'Success',
  },
  approved: {
    container: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-600',
    defaultLabel: 'Approved',
  },
  scheduled: {
    container: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
    defaultLabel: 'Scheduled',
  },
  info: {
    container: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
    defaultLabel: 'Info',
  },
  idle: {
    container: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    defaultLabel: 'Idle',
  },
  warning: {
    container: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    defaultLabel: 'Warning',
  },
  pending: {
    container: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    defaultLabel: 'Pending',
  },
  error: {
    container: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
    defaultLabel: 'Error',
  },
  danger: {
    container: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
    defaultLabel: 'Alert',
  },
  rejected: {
    container: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
    defaultLabel: 'Rejected',
  },
  disconnected: {
    container: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
    defaultLabel: 'Offline',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  className = '',
  pulse,
}) => {
  const cfg = STATUS_STYLE[status] || STATUS_STYLE.info;
  const shouldPulse = pulse ?? cfg.pulse ?? false;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${cfg.container} ${className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot} ${
          shouldPulse ? 'animate-pulse' : ''
        }`}
      />
      <span>{label ?? cfg.defaultLabel}</span>
    </span>
  );
};
