'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, History, X } from 'lucide-react';
import {
  clearComparisonHistory,
  comparisonHistoryHref,
  readComparisonHistory,
  removeComparisonHistory,
  COMPARISON_HISTORY_KEY,
  type ComparisonHistoryEntry,
} from '@/lib/comparison-history';

export function ComparisonHistory() {
  const [entries, setEntries] = useState<ComparisonHistoryEntry[]>([]);

  useEffect(() => {
    const refresh = () => setEntries(readComparisonHistory());
    const onStorage = (event: StorageEvent) => {
      if (event.key === COMPARISON_HISTORY_KEY || event.key === null) refresh();
    };
    refresh();
    window.addEventListener('storage', onStorage);
    window.addEventListener('gitcompare-history-changed', refresh);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('gitcompare-history-changed', refresh);
    };
  }, []);

  return (
    <section aria-labelledby="comparison-history-title" className="mx-auto mb-16 w-full max-w-2xl text-left">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id="comparison-history-title" className="flex items-center gap-2 text-xl font-semibold">
          <History className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          Recent comparisons
        </h2>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={clearComparisonHistory}
            className="shrink-0 rounded text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          >
            Clear all
          </button>
        )}
      </div>
      {entries.length === 0 ? (
        <p className="rounded-xl border border-border bg-card/60 p-4 text-sm text-muted-foreground">
          Your successful comparisons will appear here.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {entries.map((entry) => (
            <li key={comparisonHistoryHref(entry)} className="flex min-w-0 items-center gap-2">
              <Link
                href={comparisonHistoryHref(entry)}
                className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-border bg-card/60 p-4 transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
              >
                <span className="min-w-0 break-words text-sm font-medium">
                  {entry.userA} <span className="text-muted-foreground">vs</span> {entry.userB}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => removeComparisonHistory(entry)}
                aria-label={`Remove ${entry.userA} vs ${entry.userB} from history`}
                className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
