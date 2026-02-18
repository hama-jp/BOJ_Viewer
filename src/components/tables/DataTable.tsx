import { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
  type ColumnDef,
} from '@tanstack/react-table';
import type { BojTimeSeries, Lang } from '../../types';
import { calculatePeriodChange, calculateChangeRate } from '../../lib/utils/transform';

interface DataTableProps {
  data: BojTimeSeries[];
  lang: Lang;
}

interface RowData {
  date: string;
  [key: string]: string | number | null;
}

function formatNumber(value: number | null | undefined, locale: string): string {
  if (value == null) return 'n/a';
  return value.toLocaleString(locale === 'JP' ? 'ja-JP' : 'en-US', {
    maximumFractionDigits: 4,
  });
}

function formatPercent(value: number | null | undefined, locale: string): string {
  if (value == null) return 'n/a';
  return (
    value.toLocaleString(locale === 'JP' ? 'ja-JP' : 'en-US', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    }) + '%'
  );
}

export default function DataTable({ data, lang }: DataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const isMultiSeries = data.length > 1;

  const { rows, columns } = useMemo(() => {
    if (data.length === 0) return { rows: [] as RowData[], columns: [] as ColumnDef<RowData, unknown>[] };

    const columnHelper = createColumnHelper<RowData>();

    if (isMultiSeries) {
      // Multi-series: Date + one value column per series
      const dateMap = new Map<string, RowData>();
      for (const series of data) {
        const { SURVEY_DATES, VALUES } = series.VALUES;
        for (let i = 0; i < SURVEY_DATES.length; i++) {
          const date = SURVEY_DATES[i];
          if (!dateMap.has(date)) {
            dateMap.set(date, { date });
          }
          dateMap.get(date)![series.SERIES_CODE] = VALUES[i];
        }
      }

      const rowData = Array.from(dateMap.values()).sort((a, b) =>
        a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
      );

      const cols: ColumnDef<RowData, unknown>[] = [
        columnHelper.accessor('date', {
          header: lang === 'JP' ? '日付' : 'Date',
          cell: (info) => (
            <span className="font-mono text-xs">{info.getValue() as string}</span>
          ),
        }) as ColumnDef<RowData, unknown>,
        ...data.map((series) => {
          const name =
            lang === 'JP'
              ? (series.NAME_OF_TIME_SERIES_J ?? series.SERIES_CODE)
              : (series.NAME_OF_TIME_SERIES_E ?? series.SERIES_CODE);
          const shortName = name.length > 30 ? name.slice(0, 30) + '...' : name;

          return columnHelper.accessor(series.SERIES_CODE, {
            header: shortName,
            cell: (info) => {
              const val = info.getValue() as number | null;
              if (val == null)
                return (
                  <span className="text-[var(--color-text-secondary)]/50">n/a</span>
                );
              return <span className="tabular-nums">{formatNumber(val, lang)}</span>;
            },
          }) as ColumnDef<RowData, unknown>;
        }),
      ];

      return { rows: rowData, columns: cols };
    }

    // Single series: Date, Value, Period Change, Change Rate
    const series = data[0];
    const { SURVEY_DATES, VALUES } = series.VALUES;
    const periodChanges = calculatePeriodChange(VALUES);
    const changeRates = calculateChangeRate(VALUES);

    const rowData: RowData[] = SURVEY_DATES.map((date, i) => ({
      date,
      value: VALUES[i],
      periodChange: periodChanges[i],
      changeRate: changeRates[i],
    }));

    const cols: ColumnDef<RowData, unknown>[] = [
      columnHelper.accessor('date', {
        header: lang === 'JP' ? '日付' : 'Date',
        cell: (info) => (
          <span className="font-mono text-xs">{info.getValue() as string}</span>
        ),
      }) as ColumnDef<RowData, unknown>,
      columnHelper.accessor('value', {
        header: lang === 'JP' ? '値' : 'Value',
        cell: (info) => {
          const val = info.getValue() as number | null;
          if (val == null)
            return (
              <span className="text-[var(--color-text-secondary)]/50">n/a</span>
            );
          return <span className="tabular-nums">{formatNumber(val, lang)}</span>;
        },
      }) as ColumnDef<RowData, unknown>,
      columnHelper.accessor('periodChange', {
        header: lang === 'JP' ? '前期比' : 'Period Change',
        cell: (info) => {
          const val = info.getValue() as number | null;
          if (val == null)
            return (
              <span className="text-[var(--color-text-secondary)]/50">n/a</span>
            );
          const color =
            val > 0
              ? 'text-green-600 dark:text-green-400'
              : val < 0
                ? 'text-red-600 dark:text-red-400'
                : '';
          return (
            <span className={`tabular-nums ${color}`}>
              {val > 0 ? '+' : ''}
              {formatNumber(val, lang)}
            </span>
          );
        },
      }) as ColumnDef<RowData, unknown>,
      columnHelper.accessor('changeRate', {
        header: lang === 'JP' ? '変化率 %' : 'Change Rate %',
        cell: (info) => {
          const val = info.getValue() as number | null;
          if (val == null)
            return (
              <span className="text-[var(--color-text-secondary)]/50">n/a</span>
            );
          const color =
            val > 0
              ? 'text-green-600 dark:text-green-400'
              : val < 0
                ? 'text-red-600 dark:text-red-400'
                : '';
          return (
            <span className={`tabular-nums ${color}`}>
              {val > 0 ? '+' : ''}
              {formatPercent(val, lang)}
            </span>
          );
        },
      }) as ColumnDef<RowData, unknown>,
    ];

    return { rows: rowData, columns: cols };
  }, [data, lang, isMultiSeries]);

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (data.length === 0) return null;

  return (
    <div className="border border-[var(--color-border)] rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="bg-[var(--color-bg)]">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] border-b border-[var(--color-border)] cursor-pointer select-none hover:text-[var(--color-text)] transition-colors"
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-1">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                      {header.column.getIsSorted() === 'asc' && (
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                        </svg>
                      )}
                      {header.column.getIsSorted() === 'desc' && (
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row, rowIndex) => (
              <tr
                key={row.id}
                className={`border-b border-[var(--color-border)]/50 transition-colors hover:bg-[var(--color-primary)]/5 ${
                  rowIndex % 2 === 0 ? 'bg-[var(--color-surface)]' : 'bg-[var(--color-bg)]/50'
                }`}
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className="px-4 py-2.5 text-[var(--color-text)] whitespace-nowrap"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Row count footer */}
      <div className="px-4 py-2 text-xs text-[var(--color-text-secondary)] bg-[var(--color-bg)] border-t border-[var(--color-border)]">
        {rows.length} {lang === 'JP' ? '行' : 'rows'}
      </div>
    </div>
  );
}
