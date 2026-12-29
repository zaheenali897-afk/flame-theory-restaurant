const digits = (currency: string) => new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;

export function formatMoney(minor: number, currency: string, locale = "en") {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(minor / 10 ** digits(currency));
}
export const toMinor = (major: number, currency: string) => Math.round(major * 10 ** digits(currency));
export const toMajor = (minor: number, currency: string) => minor / 10 ** digits(currency);
