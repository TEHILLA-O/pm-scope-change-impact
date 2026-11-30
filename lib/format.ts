const moneyFormat = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 0,
});

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
  hourCycle: "h23",
});

export function formatMoney(value: number): string {
  return moneyFormat.format(Math.round(value));
}

export function formatDate(iso: string): string {
  const normalized = iso.length === 10 ? `${iso}T00:00:00Z` : iso;
  return dateFormat.format(new Date(normalized));
}

export function formatDateTime(iso: string): string {
  const normalized = iso.length === 10 ? `${iso}T00:00:00Z` : iso;
  return dateTimeFormat.format(new Date(normalized));
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function signedPercent(value: number): string {
  const rounded = Math.round(value);
  if (rounded > 0) return `+${rounded}%`;
  if (rounded < 0) return `−${Math.abs(rounded)}%`;
  return "0%";
}

export function signedDays(value: number): string {
  const rounded = Math.round(value);
  const unit = Math.abs(rounded) === 1 ? "day" : "days";
  if (rounded > 0) return `+${rounded} ${unit}`;
  if (rounded < 0) return `−${Math.abs(rounded)} ${unit}`;
  return `0 ${unit}`;
}

export function percentPhrase(value: number): string {
  return `${Math.round(value)} percent`;
}

/** User facing prose must not carry hyphens or dashes. */
export function cleanCopy(value: string): string {
  return value
    .replace(/[—–]/g, ", ")
    .replace(/\s+-\s+/g, ", ")
    .replace(/(\w)-(\w)/g, "$1 $2")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function hasDash(value: string): boolean {
  return /[-–—]/.test(value);
}
