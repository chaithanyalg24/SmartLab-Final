import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Inbox, Search } from 'lucide-react';

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
  render: (item: T, index: number) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (item: T, index: number) => string;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  filterControls?: React.ReactNode;
  toolbarTitle?: React.ReactNode;
  toolbarActions?: React.ReactNode;
  pageSize?: number;
  onRowClick?: (item: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  searchable = false,
  searchPlaceholder = 'Search...',
  searchValue,
  onSearchChange,
  filterControls,
  toolbarTitle,
  toolbarActions,
  pageSize = 10,
  onRowClick,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  className = '',
}: DataTableProps<T>) {
  const [internalSearch, setInternalSearch] = useState('');
  const [page, setPage] = useState(1);

  const effectiveSearch = searchValue !== undefined ? searchValue : internalSearch;

  useEffect(() => {
    setPage(1);
  }, [data.length, effectiveSearch]);

  const totalPages = Math.max(1, Math.ceil(data.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedData = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, safePage, pageSize]);

  const hasToolbar =
    Boolean(toolbarTitle) || searchable || Boolean(filterControls) || Boolean(toolbarActions);

  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden ${className}`}
    >
      {hasToolbar && (
        <div className="px-4 py-3.5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            {toolbarTitle && (
              <h3 className="text-xs font-bold text-[#0B1528] tracking-tight">{toolbarTitle}</h3>
            )}
            {searchable && (
              <div className="relative min-w-[220px] sm:min-w-[260px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={effectiveSearch}
                  onChange={(e) => {
                    if (onSearchChange) onSearchChange(e.target.value);
                    else setInternalSearch(e.target.value);
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-blue-500 transition-colors"
                />
              </div>
            )}
          </div>

          {(filterControls || toolbarActions) && (
            <div className="flex flex-wrap items-center gap-2">
              {filterControls}
              {toolbarActions}
            </div>
          )}
        </div>
      )}

      {data.length === 0 ? (
        <div className="py-12 px-6 text-center space-y-2">
          <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-700">{emptyTitle}</p>
          <p className="text-[11px] text-slate-500 max-w-md mx-auto">{emptyDescription}</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {columns.map((col) => {
                    const alignCls =
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                        ? 'text-center'
                        : 'text-left';
                    return (
                      <th
                        key={col.key}
                        className={`py-3 px-4 whitespace-nowrap ${alignCls} ${col.className || ''}`}
                      >
                        {col.header}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedData.map((item, idx) => {
                  const globalIndex = (safePage - 1) * pageSize + idx;
                  return (
                    <tr
                      key={rowKey(item, globalIndex)}
                      onClick={onRowClick ? () => onRowClick(item) : undefined}
                      className={`transition-colors ${
                        onRowClick
                          ? 'cursor-pointer hover:bg-blue-50/50'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      {columns.map((col) => {
                        const alignCls =
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                            ? 'text-center'
                            : 'text-left';
                        return (
                          <td
                            key={col.key}
                            className={`py-3 px-4 align-middle ${alignCls} ${col.className || ''}`}
                          >
                            {col.render(item, globalIndex)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-[11px] text-slate-600">
              <span className="font-mono tabular-nums">
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, data.length)} of {data.length}
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-7 px-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <span className="px-2 font-mono font-semibold tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-7 px-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
