import type { UnitType } from '../types.ts';

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundQty(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function formatCurrency(amount: number, currency = 'PKR ', showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const formatted = abs.toLocaleString('en-PK', {
    minimumFractionDigits: showDecimals ? 2 : Number.isInteger(abs) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${safe < 0 ? '-' : ''}${currency}${formatted}`;
}

export function formatQty(qty: number, unit: UnitType): string {
  const clean = roundQty(qty);
  if (unit === 'kg') {
    if (clean > 0 && clean < 1) {
      return `${Math.round(clean * 1000)} g`;
    }
    return `${clean % 1 === 0 ? clean.toFixed(0) : clean.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')} kg`;
  }
  if (unit === 'L') {
    return `${clean % 1 === 0 ? clean.toFixed(0) : clean.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')} L`;
  }
  return `${clean % 1 === 0 ? clean.toFixed(0) : clean.toFixed(2)} ${unit}`;
}

export function formatDateKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSameDay(a: Date | string, b: Date | string): boolean {
  return formatDateKey(a) === formatDateKey(b);
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short' });
}

export function formatFullDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' });
}

export function formatDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const todayKey = formatDateKey(new Date());
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  if (dateKey === todayKey) return 'Today';
  if (dateKey === formatDateKey(yest)) return 'Yest.';
  return dt.toLocaleDateString('en-PK', { weekday: 'short' });
}

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function calculateBillTotals(params: {
  subtotal: number;
  discountType: 'percent' | 'flat';
  discountValue: number;
  taxEnabled: boolean;
  taxRate: number;
  roundOffEnabled: boolean;
}) {
  const subtotal = roundMoney(Math.max(0, params.subtotal));
  const rawDiscount =
    params.discountType === 'percent'
      ? (subtotal * Math.max(0, Math.min(100, params.discountValue))) / 100
      : Math.max(0, params.discountValue);
  const discountAmount = roundMoney(Math.min(subtotal, rawDiscount));
  const taxableAmount = roundMoney(Math.max(0, subtotal - discountAmount));
  const taxAmount = params.taxEnabled
    ? roundMoney((taxableAmount * Math.max(0, params.taxRate)) / 100)
    : 0;
  const exactTotal = roundMoney(taxableAmount + taxAmount);
  const total = params.roundOffEnabled ? Math.round(exactTotal) : exactTotal;
  const roundOff = roundMoney(total - exactTotal);

  return { subtotal, discountAmount, taxableAmount, taxAmount, exactTotal, roundOff, total };
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
