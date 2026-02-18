import type { BojTimeSeries } from '../../types';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';

function buildRows(data: BojTimeSeries[]): string[][] {
  if (data.length === 0) return [];

  // Collect all unique dates
  const dateSet = new Set<string>();
  for (const series of data) {
    for (const d of series.VALUES.SURVEY_DATES) {
      dateSet.add(d);
    }
  }
  const dates = Array.from(dateSet).sort();

  // Build value lookup per series
  const seriesMap = new Map<string, Map<string, number | null>>();
  for (const series of data) {
    const lookup = new Map<string, number | null>();
    for (let i = 0; i < series.VALUES.SURVEY_DATES.length; i++) {
      lookup.set(series.VALUES.SURVEY_DATES[i], series.VALUES.VALUES[i]);
    }
    seriesMap.set(series.SERIES_CODE, lookup);
  }

  // Header row
  const header = ['Date', ...data.map((s) => s.SERIES_CODE)];

  // Data rows
  const rows = dates.map((date) => {
    const row: string[] = [date];
    for (const series of data) {
      const val = seriesMap.get(series.SERIES_CODE)?.get(date);
      row.push(val != null ? String(val) : '');
    }
    return row;
  });

  return [header, ...rows];
}

export function exportCSV(data: BojTimeSeries[], filename: string): void {
  const rows = buildRows(data);
  const csv = rows.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
  const bom = '\uFEFF';
  const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
  saveAs(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function exportExcel(data: BojTimeSeries[], filename: string): void {
  const rows = buildRows(data);
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export async function exportPNG(elementId: string, filename: string): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) throw new Error(`Element #${elementId} not found`);
  const canvas = await html2canvas(element);
  canvas.toBlob((blob) => {
    if (blob) saveAs(blob, filename.endsWith('.png') ? filename : `${filename}.png`);
  });
}

export async function copyToClipboard(data: BojTimeSeries[]): Promise<void> {
  const rows = buildRows(data);
  const tsv = rows.map((row) => row.join('\t')).join('\n');
  await navigator.clipboard.writeText(tsv);
}
