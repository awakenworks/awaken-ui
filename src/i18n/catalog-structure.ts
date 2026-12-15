export type TranslationCatalogIssue = Readonly<{
  key: string;
  part?: string;
  code: "missing_key" | "unexpected_key" | "duplicate_key" | "empty_message"
    | "placeholder_mismatch" | "code_token_missing" | "translation_artifact";
}>;

type StaticCatalog = Readonly<Record<string, string>>;
const tokens = (value: string, pattern: RegExp) => [...value.matchAll(pattern)].map((match) => match[1] ?? match[0]);
const fullMatches = (value: string, pattern: RegExp) => [...value.matchAll(pattern)].map((match) => match[0]);
const placeholders = (value: string) => tokens(value, /\{[A-Za-z0-9_.-]+\}/g).sort();
const codeTokens = (value: string) => tokens(value, /`([^`]+)`/g);
const SENTINEL_ARTIFACT_RE = /▁|⁇|\{\\fn|9876\d+|97650\d+|000\s+987\d*|&quot;/g;
const LOCALE_LEAKAGE_RE =
  /[（(]\s*(?:中文\s*[（(]\s*(?:简体|繁體|繁体)\s*[）)]|中文\s*[）)]\s*[,，]\s*[（(]\s*(?:简体|繁體|繁体)|(?:简体|繁體|繁体)中文|日本語|韩语|韓語|한국어)\s*[）)]/gu;
const MT_CORRUPTED_UNIT_RE = /毫秒\s*[（(]\s*千米\s*[）)]/gu;
const WORD_STUTTER_RE = /(?<!\p{L})(\p{L}{3,})(?:\s+\1){2,}(?!\p{L})/gu;
const artifacts = (value: string) => [
  ...fullMatches(value, SENTINEL_ARTIFACT_RE),
  ...fullMatches(value, LOCALE_LEAKAGE_RE),
  ...fullMatches(value, MT_CORRUPTED_UNIT_RE),
  ...fullMatches(value, WORD_STUTTER_RE),
];

/** Inspect static product-owned fragments without merging away duplicate
 * ownership or changing any input. Source messages, not stable key ids, own
 * parameter/code constraints. Structural success is not semantic review. */
export function inspectTranslationCatalog(
  source: StaticCatalog,
  parts: Readonly<Record<string, StaticCatalog>>,
): readonly TranslationCatalogIssue[] {
  const issues: TranslationCatalogIssue[] = [];
  const owners = new Set<string>();
  for (const [part, messages] of Object.entries(parts)) {
    for (const [key, value] of Object.entries(messages)) {
      const issue = (code: TranslationCatalogIssue["code"]) => issues.push({ code, key, part });
      if (owners.has(key)) issue("duplicate_key");
      owners.add(key);
      if (!Object.hasOwn(source, key)) { issue("unexpected_key"); continue; }
      const original = source[key]!;
      if (!value.trim()) issue("empty_message");
      if (JSON.stringify(placeholders(original)) !== JSON.stringify(placeholders(value))) issue("placeholder_mismatch");
      const present = new Set(codeTokens(value));
      if (codeTokens(original).some((token) => !present.has(token))) issue("code_token_missing");
      const declared = new Set(artifacts(original));
      if (artifacts(value).some((token) => !declared.has(token))) issue("translation_artifact");
    }
  }
  for (const key of Object.keys(source)) if (!owners.has(key)) issues.push({ code: "missing_key", key });
  return issues;
}
