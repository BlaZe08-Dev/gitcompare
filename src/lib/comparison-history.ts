import { GITHUB_USERNAME_REGEX } from './comparison-usernames';

export const COMPARISON_HISTORY_KEY = 'gitcompare:comparison-history:v1';
export const HISTORY_LIMIT = 5;

export type ComparisonHistoryEntry = {
  userA: string;
  userB: string;
  comparedAt: string;
};

function isEntry(value: unknown): value is ComparisonHistoryEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<ComparisonHistoryEntry>;
  return typeof entry.userA === 'string' && GITHUB_USERNAME_REGEX.test(entry.userA)
    && typeof entry.userB === 'string' && GITHUB_USERNAME_REGEX.test(entry.userB)
    && entry.userA.toLowerCase() !== entry.userB.toLowerCase()
    && typeof entry.comparedAt === 'string' && Number.isFinite(Date.parse(entry.comparedAt));
}

/** Same two users in either order, ignoring case. */
function pairKey(entry: ComparisonHistoryEntry): string {
  return [entry.userA.toLowerCase(), entry.userB.toLowerCase()].sort().join('|');
}

export function addComparisonHistory(
  entries: ComparisonHistoryEntry[], entry: ComparisonHistoryEntry,
): ComparisonHistoryEntry[] {
  if (!isEntry(entry)) return entries.slice(0, HISTORY_LIMIT);
  const key = pairKey(entry);
  return [entry, ...entries.filter(item => pairKey(item) !== key)].slice(0, HISTORY_LIMIT);
}

export function readComparisonHistory(): ComparisonHistoryEntry[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(COMPARISON_HISTORY_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter(isEntry).slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

function writeComparisonHistory(entries: ComparisonHistoryEntry[]): void {
  try {
    window.localStorage.setItem(COMPARISON_HISTORY_KEY, JSON.stringify(entries));
    window.dispatchEvent(new Event('gitcompare-history-changed'));
  } catch {
    // Comparisons remain available when browser storage is blocked or full.
  }
}

export function saveComparisonHistory(userA: string, userB: string): void {
  writeComparisonHistory(addComparisonHistory(readComparisonHistory(), {
    userA, userB, comparedAt: new Date().toISOString(),
  }));
}

export function removeComparisonHistory(entry: ComparisonHistoryEntry): void {
  const key = pairKey(entry);
  writeComparisonHistory(readComparisonHistory().filter(item => pairKey(item) !== key));
}

export function clearComparisonHistory(): void {
  writeComparisonHistory([]);
}

export function comparisonHistoryHref(entry: ComparisonHistoryEntry): string {
  return '/compare?' + new URLSearchParams({ user1: entry.userA, user2: entry.userB }).toString();
}
