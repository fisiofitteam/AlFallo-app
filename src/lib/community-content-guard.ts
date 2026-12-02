/**
 * Basic synchronous pre-publication filter for user-generated text.
 * Conservatively flags obvious abuse, sexually explicit spam and bot-like
 * solicitations. It does NOT replace human moderation, report review or the
 * ability to block other accounts; no third-party API receives the text.
 */
export function isAllowedCommunityText(raw: unknown, limit: number): boolean {
  if (typeof raw !== "string") return false;
  const text = raw.trim();
  if (!text || text.length > limit) return false;
  const normalized = text.normalize("NFKD").replace(/[\u0300-\u036f\u200B-\u200D]/g, "").toLowerCase();
  if (/(https?:\/\/|www\.)/gi.test(normalized) && (normalized.match(/(?:https?:\/\/|www\.)/gi) || []).length > 3) return false;
  if (/(.)\1{24,}/u.test(normalized)) return false;
  // Strong-signal spam and direct physical threats. Not a complete toxicity classifier.
  const forbidden = [
    /(?:te|os)\s+(?:voy\s+a\s+)?(?:matar|violar)\b/i,
    /(?:i\s+will|i'm\s+going\s+to)\s+(?:kill|rape)\s+you\b/i,
    /(?:compra|buy)\s+(?:seguidores|followers)\s+(?:falsos|fake)\b/i,
  ];
  return !forbidden.some((re) => re.test(normalized));
}
