export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  DISPLAY_NAME_MAX: 120,
  EMAIL_MAX: 254,
  PHOTO_URL_MAX: 1024,
  TITLE_MAX: 200,
  PROBLEM_URL_MAX: 500,
  PROBLEM_TEXT_MAX: 20000,
  NOTES_MAX: 10000,
  ACTIVE_CODE_MAX: 25000,
  COMPLEXITY_MAX: 120,
  TOPICS_MAX_COUNT: 15,
  TOPIC_NAME_MAX: 60,
  FONT_SIZE_MIN: 11,
  FONT_SIZE_MAX: 22,
  TIMEOUT_MS_MIN: 1000,
  TIMEOUT_MS_MAX: 10000,
  MEMORY_MB_MIN: 64,
  MEMORY_MB_MAX: 512,
} as const;

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, BLUEPRINT_LIMITS.ID_MAX);
  return cleaned.length > 0 ? cleaned : `id_${Date.now()}`;
}

export function truncate(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

export function clampInt(value: number, min: number, max: number): number {
  const rounded = Math.round(Number.isFinite(value) ? value : min);
  return Math.max(min, Math.min(max, rounded));
}

export function sanitizeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return truncate(parsed.toString(), BLUEPRINT_LIMITS.PROBLEM_URL_MAX);
    }
    return '';
  } catch {
    return '';
  }
}
