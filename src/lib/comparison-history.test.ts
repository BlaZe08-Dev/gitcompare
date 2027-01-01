import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  addComparisonHistory, clearComparisonHistory, comparisonHistoryHref, readComparisonHistory,
  removeComparisonHistory, saveComparisonHistory, COMPARISON_HISTORY_KEY, type ComparisonHistoryEntry,
} from './comparison-history';

const entry = (userA: string, userB: string): ComparisonHistoryEntry => ({
  userA, userB, comparedAt: '2026-01-01T00:00:00.000Z',
});

function stubStorage(entries: ComparisonHistoryEntry[]) {
  let stored = JSON.stringify(entries);
  const dispatchEvent = vi.fn<(event: Event) => boolean>();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: () => stored,
      setItem: (key: string, value: string) => { expect(key).toBe(COMPARISON_HISTORY_KEY); stored = value; },
    },
    dispatchEvent,
  });
  return dispatchEvent;
}

afterEach(() => vi.unstubAllGlobals());

describe('comparison history', () => {
  it('keeps the five most recent distinct pairs, ignoring case and order', () => {
    let history: ComparisonHistoryEntry[] = [];
    for (const name of ['one', 'two', 'three', 'four', 'five', 'six']) {
      history = addComparisonHistory(history, entry(name, 'other'));
    }
    expect(history.map(item => item.userA)).toEqual(['six', 'five', 'four', 'three', 'two']);
    history = addComparisonHistory(history, entry('OTHER', 'FIVE'));
    expect(history).toHaveLength(5);
    expect(history[0]).toEqual(entry('OTHER', 'FIVE'));
    expect(history.filter(item => item.userA.toLowerCase() === 'five')).toHaveLength(0);
  });

  it('handles corrupt and unavailable storage', () => {
    vi.stubGlobal('window', { localStorage: { getItem: () => '{broken' } });
    expect(readComparisonHistory()).toEqual([]);
    vi.stubGlobal('window', { get localStorage() { throw new Error('disabled'); } });
    expect(readComparisonHistory()).toEqual([]);
    expect(() => saveComparisonHistory('one', 'two')).not.toThrow();
  });

  it('validates stored entries and persists successful pairs', () => {
    let stored = JSON.stringify([entry('one', 'two'), { userA: 'bad' }]);
    const dispatchEvent = vi.fn();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => stored,
        setItem: (key: string, value: string) => { expect(key).toBe(COMPARISON_HISTORY_KEY); stored = value; },
      },
      dispatchEvent,
    });
    expect(readComparisonHistory()).toEqual([entry('one', 'two')]);
    saveComparisonHistory('three', 'four');
    expect(readComparisonHistory().map(item => item.userA)).toEqual(['three', 'one']);
    expect(dispatchEvent).toHaveBeenCalledOnce();
  });

  it('builds a one-click comparison link', () => {
    expect(comparisonHistoryHref(entry('one', 'two'))).toBe('/compare?user1=one&user2=two');
  });

  it.each([
    ['same order', entry('one', 'two')],
    ['swapped order', entry('two', 'one')],
    ['different case', entry('ONE', 'Two')],
    ['swapped order and different case', entry('TWO', 'One')],
  ])('removes only the chosen pair: %s', (_label, target) => {
    const dispatchEvent = stubStorage([entry('one', 'two'), entry('one', 'three'), entry('four', 'two')]);
    removeComparisonHistory(target);
    expect(readComparisonHistory()).toEqual([entry('one', 'three'), entry('four', 'two')]);
    expect(dispatchEvent).toHaveBeenCalledOnce();
    expect(dispatchEvent.mock.calls[0][0].type).toBe('gitcompare-history-changed');
  });

  it('clears every pair and tells the page', () => {
    const dispatchEvent = stubStorage([entry('one', 'two'), entry('three', 'four')]);
    clearComparisonHistory();
    expect(readComparisonHistory()).toEqual([]);
    expect(dispatchEvent).toHaveBeenCalledOnce();
    expect(dispatchEvent.mock.calls[0][0].type).toBe('gitcompare-history-changed');
  });

  it('does not throw on remove or clear when storage is blocked', () => {
    vi.stubGlobal('window', { get localStorage() { throw new Error('disabled'); } });
    expect(() => removeComparisonHistory(entry('one', 'two'))).not.toThrow();
    expect(() => clearComparisonHistory()).not.toThrow();
  });

  it('accepts 39-character usernames and rejects 40', () => {
    const longest = entry('a'.repeat(39), 'b'.repeat(39));
    stubStorage([longest, entry('a'.repeat(40), 'two'), entry('one', 'b'.repeat(40))]);
    expect(readComparisonHistory()).toEqual([longest]);
  });
});
