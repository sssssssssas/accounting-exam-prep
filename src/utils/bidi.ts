export type BidiToken = {
  type: 'text' | 'math' | 'ltr';
  value: string;
};

/**
 * Pure-LTR math expression patterns (no Hebrew inside).
 * Preserves Hebrew prefixes (ב-2025, ל-5, ה-EX, ו-NRV) outside LTR runs
 * and excludes en-dash (–) so Hebrew ranges (יחידות 1–8) stay natural RTL.
 */
const ATOM = String.raw`(?:min\(\s*\d[\d,.]*(?:\s*,\s*\d[\d,.]*)*\s*\)|[A-Za-z]\(\s*[A-Za-z0-9+\-−×÷.,\s]+\s*\)|\(\s*[+\-−]?\d[\d,.]*%?[A-Za-z]?\s*\)|\(\s*(?:[A-Za-z0-9.,]+(?:\s*[+\-−×÷/]\s*[A-Za-z0-9.,]+)+)\s*\)|\d[\d,.]*(?:%|[A-Za-z]+)?|[A-Za-z]+%?)`;
const BINARY_OP = String.raw`(?:\s*[=×÷+−<>≠]\s*|\s+-\s+|(?<=[0-9A-Za-z)])\/(?=[0-9A-Za-z(]))`;
const MATH_CORE = String.raw`${ATOM}(?:${BINARY_OP}${ATOM})+`;
const MATH_PATTERN = String.raw`(?<![\u0590-\u05FF\-A-Za-z0-9])${MATH_CORE}(?:\s*₪)?`;

const SIGNED_STANDALONE = String.raw`(?<![\u0590-\u05FF\-A-Za-z0-9])(?:\([+\-−]\d[\d,.]*%?\)|[+\-−]\d[\d,.]*%?(?:\s*₪)?|\(\d[\d,.]+\))`;
const MIN_STANDALONE = String.raw`(?<![A-Za-z0-9_])min\(\s*\d[\d,.]*(?:\s*,\s*\d[\d,.]*)*\s*\)`;
const NUMBER_VAR_COEFF = String.raw`(?<![\u0590-\u05FFA-Za-z0-9])\d[\d,.]*[A-Za-z](?![A-Za-z0-9])`;
const ENGLISH_TERM = String.raw`(?<![A-Za-z0-9])(?:(?:IAS|IFRS)\s+\d+|US\s+GAAP|Pro-rata|[A-Za-z][A-Za-z0-9\-]*[A-Za-z0-9]|[A-Za-z]%|[XYST])(?![A-Za-z0-9])`;

const TOKEN_RE = new RegExp(
  `(?<math>${MATH_PATTERN})|(?<ltr>${MIN_STANDALONE}|${SIGNED_STANDALONE}|${NUMBER_VAR_COEFF}|${ENGLISH_TERM})`,
  'g'
);

/**
 * Splits mixed Hebrew / English / numeric / equation text into BiDi-safe spans.
 * Guarantees exact round-trip preservation: tokens.map(t => t.value).join('') === input.
 */
export function tokenizeBidi(input: string): BidiToken[] {
  if (!input) return [];

  const tokens: BidiToken[] = [];
  let cursor = 0;

  for (const match of input.matchAll(TOKEN_RE)) {
    const start = match.index ?? 0;
    let value = match[0];

    // Guard against matching a Hebrew prefix hyphen like "מ-" or "ל-" at start of LTR run
    if (start < cursor) continue;

    // Trim trailing spaces and sentence punctuation (e.g. "4/10," or "120,000.")
    // so punctuation flows naturally on the RTL side outside the <bdi> chip.
    const trailingMatch = value.match(/[.,;:\s]+$/);
    const trailing = trailingMatch ? trailingMatch[0] : '';
    if (trailing) {
      value = value.slice(0, -trailing.length);
    }

    if (!value) continue;

    if (start > cursor) {
      tokens.push({ type: 'text', value: input.slice(cursor, start) });
    }

    const kind: BidiToken['type'] = match.groups?.math ? 'math' : 'ltr';
    tokens.push({ type: kind, value });

    if (trailing) {
      tokens.push({ type: 'text', value: trailing });
    }
    cursor = start + match[0].length;
  }

  if (cursor < input.length) {
    tokens.push({ type: 'text', value: input.slice(cursor) });
  }

  return tokens;
}
