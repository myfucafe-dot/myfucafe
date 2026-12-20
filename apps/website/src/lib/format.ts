const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
});

/** Format a peso amount for display. */
export function formatPeso(amount: number | string): string {
  return peso.format(Number(amount) || 0);
}

/** Convert a peso amount to whole centavos (avoids floating-point drift in previews). */
export function toCentavos(amount: number | string): number {
  return Math.round((Number(amount) || 0) * 100);
}

/** Only allow redirects to paths inside this site. */
export function safeNext(value: string | null | undefined, fallback = "/account"): string {
  if (value && value.startsWith("/") && !value.startsWith("//")) return value;
  return fallback;
}
