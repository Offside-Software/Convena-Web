/**
 * Strips HTML tags and trims leading/trailing whitespace to prevent stored XSS.
 */
export function sanitizeString(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/<[^>]*>?/gm, '').trim();
}

export function sanitizeOptionalString(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  const cleaned = sanitizeString(String(value));
  return cleaned.length > 0 ? cleaned : undefined;
}
