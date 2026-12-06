import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { Column } from '@dataverity/contracts';
import { ArrowDown, ArrowUp, Columns3, Search } from 'lucide-react';

export interface DataGridProps {
  columns: Column[];
  rows: string[][];
  nullTokens?: string[];
  onSelectRow?: (rowIndex: number, row: string[]) => void;
  heightPx?: number;
}

export function DataGrid({
  columns,
  rows,
  nullTokens = ['', 'NULL', 'null', 'NA', 'N/A', 'NaN'],
  onSelectRow,
  heightPx = 420,
}: DataGridProps) {
  const [search, setSearch] = useState('');
  const [sortColIdx, setSortColIdx] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [hiddenColIds, setHiddenColIds] = useState<Set<string>>(() => new Set());
  const [showColMenu, setShowColMenu] = useState(false);
  const parentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showColMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowColMenu(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showColMenu]);

  const visibleColumns = useMemo(
    () =>
      columns
        .map((col, idx) => ({ col, idx }))
        .filter(({ col }) => !hiddenColIds.has(col.id)),
    [columns, hiddenColIds]
  );

  const toggleColumnVisibility = (colId: string) => {
    setHiddenColIds((prev) => {
      const next = new Set(prev);
      if (next.has(colId)) {
        next.delete(colId);
      } else if (columns.length - next.size > 1) {
        next.add(colId);
      }
      return next;
    });
  };

  const nullSet = useMemo(() => new Set(nullTokens), [nullTokens]);

  const filteredAndSortedIndices = useMemo(() => {
    const q = search.trim().toLowerCase();
    const indices: number[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      if (!q || row.some((cell) => cell.toLowerCase().includes(q))) {
        indices.push(i);
      }
    }

    if (sortColIdx !== null) {
      const col = columns[sortColIdx];
      const isNum = col?.logicalType === 'integer' || col?.logicalType === 'decimal';
      indices.sort((aIdx, bIdx) => {
        const av = rows[aIdx]?.[sortColIdx] ?? '';
        const bv = rows[bIdx]?.[sortColIdx] ?? '';
        const aNull = nullSet.has(av) || (av.trim() !== '' && nullSet.has(av.trim()));
        const bNull = nullSet.has(bv) || (bv.trim() !== '' && nullSet.has(bv.trim()));
        if (aNull && bNull) return 0;
        if (aNull) return 1;
        if (bNull) return -1;

        let cmp: number;
        if (isNum) {
          const an = Number(av);
          const bn = Number(bv);
          cmp = Number.isFinite(an) && Number.isFinite(bn) ? an - bn : av.localeCompare(bv);
        } else {
          cmp = av.localeCompare(bv);
        }
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }

    return indices;
  }, [rows, search, sortColIdx, sortDir, columns, nullSet]);

  const rowVirtualizer = useVirtualizer({
    count: filteredAndSortedIndices.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 12,
  });

  const toggleSort = (idx: number) => {
    if (sortColIdx === idx) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColIdx(idx);
      setSortDir('asc');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
            aria-hidden={true}
          />
          <input
            type="search"
            aria-label="Filter rows across columns"
            placeholder="Filter rows..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)]"
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColMenu((s) => !s)}
              aria-expanded={showColMenu}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-muted)] cursor-pointer"
            >
              <Columns3 className="w-3.5 h-3.5" aria-hidden={true} />
              <span>
                Columns ({visibleColumns.length}/{columns.length})
              </span>
            </button>
            {showColMenu ? (
              <div className="absolute right-0 mt-1 z-30 w-56 max-h-64 overflow-auto rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-2 shadow-[var(--shadow-md)] space-y-1">
                {columns.map((col) => {
                  const visible = !hiddenColIds.has(col.id);
                  return (
                    <label
                      key={col.id}
                      className="flex items-center gap-2 px-1.5 py-1 rounded text-xs hover:bg-[var(--color-bg-muted)] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={visible}
                        onChange={() => toggleColumnVisibility(col.id)}
                      />
                      <span className="truncate font-mono">{col.name}</span>
                    </label>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="text-xs text-[var(--color-text-secondary)] tabular-nums" aria-live="polite">
            Showing <strong>{filteredAndSortedIndices.length.toLocaleString()}</strong> of{' '}
            <strong>{rows.length.toLocaleString()}</strong> rows (exact)
          </div>
        </div>
      </div>

      <div
        ref={parentRef}
        role="region"
        aria-label="Dataset virtualized explorer"
        style={{ height: `${heightPx}px` }}
        className="overflow-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 bg-[var(--color-bg-muted)] border-b border-[var(--color-border)]">
            <tr>
              <th className="px-3 py-2 font-semibold text-[var(--color-text-muted)] w-14 border-r border-[var(--color-border-subtle)]">
                #
              </th>
              {visibleColumns.map(({ col, idx }) => {
                const isSorted = sortColIdx === idx;
                return (
                  <th
                    key={col.id}
                    aria-sort={isSorted ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className="px-3 py-2 font-semibold text-[var(--color-text-primary)] border-r border-[var(--color-border-subtle)] min-w-[140px]"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(idx)}
                      className="flex items-center justify-between gap-2 w-full text-left cursor-pointer hover:text-[var(--color-primary)]"
                    >
                      <span className="truncate">{col.name}</span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-[var(--color-text-muted)]">
                          {col.logicalType}
                        </span>
                        {isSorted ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="w-3 h-3" aria-hidden={true} />
                          ) : (
                            <ArrowDown className="w-3 h-3" aria-hidden={true} />
                          )
                        ) : null}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              position: 'relative',
            }}
          >
            {rowVirtualizer.getVirtualItems().map((vRow) => {
              const actualIdx = filteredAndSortedIndices[vRow.index]!;
              const row = rows[actualIdx]!;
              return (
                <tr
                  key={actualIdx}
                  onClick={() => onSelectRow?.(actualIdx, row)}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: `${vRow.size}px`,
                    transform: `translateY(${vRow.start}px)`,
                  }}
                  className="flex items-center border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-muted)]/60 cursor-pointer"
                >
                  <td className="px-3 py-1.5 w-14 shrink-0 font-mono text-[var(--color-text-muted)] tabular-nums border-r border-[var(--color-border-subtle)]">
                    {actualIdx + 1}
                  </td>
                  {visibleColumns.map(({ col, idx: cIdx }) => {
                    const cell = row[cIdx] ?? '';
                    const isNull =
                      nullSet.has(cell) || (cell.trim() !== '' && nullSet.has(cell.trim()));
                    return (
                      <td
                        key={col.id}
                        className={`px-3 py-1.5 min-w-[140px] flex-1 truncate font-mono border-r border-[var(--color-border-subtle)] ${
                          isNull
                            ? 'italic text-[var(--color-warning)] bg-[var(--color-warning-bg)]/40'
                            : 'text-[var(--color-text-primary)]'
                        }`}
                        title={cell}
                      >
                        {isNull ? (cell === '' ? '⟨empty⟩' : `⟨${cell}⟩`) : cell}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
