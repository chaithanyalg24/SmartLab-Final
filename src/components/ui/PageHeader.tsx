import React from 'react';
import { ChevronRight } from 'lucide-react';

interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  breadcrumbs,
  actions,
  badge,
  className = '',
}) => (
  <div
    className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1 ${className}`}
  >
    <div className="space-y-1 min-w-0">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
          {breadcrumbs.map((bc, idx) => (
            <React.Fragment key={`${bc.label}-${idx}`}>
              {idx > 0 && <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />}
              {bc.onClick ? (
                <button
                  type="button"
                  onClick={bc.onClick}
                  className="hover:text-blue-600 transition-colors"
                >
                  {bc.label}
                </button>
              ) : (
                <span className={idx === breadcrumbs.length - 1 ? 'text-blue-700 font-semibold' : ''}>
                  {bc.label}
                </span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B1528] tracking-tight">
          {title}
        </h1>
        {badge}
      </div>
      {description && <p className="text-xs text-slate-600 leading-relaxed">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);
