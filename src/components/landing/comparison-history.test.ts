// @vitest-environment happy-dom
import { createElement } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { COMPARISON_HISTORY_KEY, readComparisonHistory } from '@/lib/comparison-history';
import { ComparisonHistory } from './comparison-history';

const entry = (userA: string, userB: string) => ({
  userA, userB, comparedAt: '2026-01-01T00:00:00.000Z',
});

beforeEach(() => {
  localStorage.setItem(COMPARISON_HISTORY_KEY, JSON.stringify([entry('one', 'two'), entry('three', 'four')]));
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const hrefs = () => screen.queryAllByRole('link').map((link) => link.getAttribute('href'));

describe('ComparisonHistory', () => {
  it('removes only the clicked pair', () => {
    render(createElement(ComparisonHistory));
    expect(hrefs()).toEqual(['/compare?user1=one&user2=two', '/compare?user1=three&user2=four']);

    fireEvent.click(screen.getByRole('button', { name: 'Remove one vs two from history' }));

    expect(hrefs()).toEqual(['/compare?user1=three&user2=four']);
    expect(readComparisonHistory()).toEqual([entry('three', 'four')]);
  });

  it('clears the list, then hides Clear all and shows the empty message', () => {
    render(createElement(ComparisonHistory));

    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));

    expect(hrefs()).toEqual([]);
    expect(readComparisonHistory()).toEqual([]);
    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(screen.getByRole('heading', { name: 'Recent comparisons' })).toBeTruthy();
    expect(screen.getByText('Your successful comparisons will appear here.')).toBeTruthy();
  });

  it('keeps every button outside the links', () => {
    render(createElement(ComparisonHistory));
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
    expect(buttons.filter((button) => button.closest('a'))).toEqual([]);
  });
});
