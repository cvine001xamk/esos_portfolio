/**
 * Formatting helpers using Finnish (fi-FI) conventions:
 * commas as decimal separators, spaces for thousands, and currency symbol after the number.
 */

export function formatPercent(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return `${value.toFixed(decimals).replace(".", ",")} %`;
}

export function formatSignedPercent(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  const formatted = Math.abs(value).toFixed(decimals).replace(".", ",");
  if (value > 0) {
    return `+${formatted} %`;
  }
  if (value < 0) {
    return `−${formatted} %`;
  }
  return `0,${"0".repeat(decimals)} %`;
}

export function formatCurrencyAmount(
  amount: number | null | undefined,
  currency = "EUR",
  decimals = 2
): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return "—";
  }
  return new Intl.NumberFormat("fi-FI", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function formatIndexLevel(level: number | null | undefined, decimals = 0): string {
  if (level === null || level === undefined || !Number.isFinite(level)) {
    return "—";
  }
  return new Intl.NumberFormat("fi-FI", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(level);
}

export function formatDateShort(isoDate: string | undefined): string {
  if (!isoDate) return "—";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("fi-FI", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function formatTimestamp(isoString: string | undefined): string {
  if (!isoString) return "—";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return new Intl.DateTimeFormat("fi-FI", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}
