const faNumber = new Intl.NumberFormat('fa-IR');
const faDate = new Intl.DateTimeFormat('fa-IR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});
const faDateTime = new Intl.DateTimeFormat('fa-IR', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const faShortDate = new Intl.DateTimeFormat('fa-IR', {
  month: 'short',
  day: 'numeric',
});

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

export function formatNumber(value: number): string {
  return faNumber.format(Math.round(value));
}

/**
 * Converts integer Rial values stored in backend (*_rial) to Toman for user display.
 */
export function rialToToman(amountRial: number): number {
  return Math.floor(amountRial / 10);
}

export function formatToman(amountRial: number, includeUnit = true): string {
  const formatted = faNumber.format(rialToToman(amountRial));
  return includeUnit ? `${formatted} تومان` : formatted;
}

export function formatRial(amountRial: number): string {
  return `${faNumber.format(amountRial)} ریال`;
}

export function formatPersianDate(isoString: string): string {
  try {
    return faDate.format(new Date(isoString));
  } catch {
    return toPersianDigits(isoString);
  }
}

export function formatPersianDateTime(isoString: string): string {
  try {
    return faDateTime.format(new Date(isoString));
  } catch {
    return toPersianDigits(isoString);
  }
}

export function formatPersianShortDate(isoString: string): string {
  try {
    return faShortDate.format(new Date(isoString));
  } catch {
    return toPersianDigits(isoString);
  }
}

export function formatCountdown(remainingSeconds: number): string {
  const safe = Math.max(0, Math.floor(remainingSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  const padded = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return toPersianDigits(padded);
}

export function sanitizeSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const bom = '\uFEFF';
  const lines = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))];
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
