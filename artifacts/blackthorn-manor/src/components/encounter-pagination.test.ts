import assert from 'node:assert/strict';
import test from 'node:test';
import { paginateMeasuredNarrative } from './encounter-pagination';

test('the full narrative uses all available space without reserving an unnecessary pager', () => {
  const text = 'The figure remains perfectly still.\n\nThe chamber is silent.';
  const pages = paginateMeasuredNarrative(text, (candidate, hasMore) => candidate.length + (hasMore ? 30 : 0) <= text.length);
  assert.deepEqual(pages, [{ start: 0, end: text.length }]);
});

test('measured pages fit with their continuation controls and preserve every character', () => {
  const text = 'Someone stands ahead.\n\nThe distance is not great. Every detail seems to slip away.\n\nWatching.\nWaiting.\n\nThen it takes a step toward you.';
  const fits = (candidate: string, more: boolean) => candidate.trim().length + (more ? 20 : 0) <= 75;
  const pages = paginateMeasuredNarrative(text, fits);
  assert.ok(pages.length > 1);
  assert.equal(pages.map(page => text.slice(page.start, page.end)).join(''), text);
  pages.forEach((page, index) => assert.ok(fits(text.slice(page.start, page.end), index < pages.length - 1)));
});

test('the last page does not reserve space for Continue Reading', () => {
  const text = 'First paragraph.\n\nSecond paragraph with a longer final sentence.';
  const pages = paginateMeasuredNarrative(text, (candidate, more) => candidate.trim().length + (more ? 22 : 0) <= 49);
  assert.equal(pages.length, 2);
  assert.equal(text.slice(pages[1].start).trim(), 'Second paragraph with a longer final sentence.');
});

test('long unbroken text progresses without dropping characters', () => {
  const text = 'abcdefghijklmnopqrstuvwx';
  const pages = paginateMeasuredNarrative(text, (candidate, more) => candidate.length + (more ? 2 : 0) <= 8);
  assert.equal(pages.map(page => text.slice(page.start, page.end)).join(''), text);
  assert.ok(pages.every(page => page.end > page.start));
  assert.ok(pages.every((page, index) => page.end - page.start + (index < pages.length - 1 ? 2 : 0) <= 8));
});

test('repagination retains an original-text offset for locating the current reading position', () => {
  const text = 'A figure waits.\n\nIt neither advances nor retreats.\n\nThen it slowly raises its head.';
  const narrow = paginateMeasuredNarrative(text, (candidate, more) => candidate.length + (more ? 10 : 0) <= 40);
  const offset = narrow[1].start;
  const wide = paginateMeasuredNarrative(text, (candidate, more) => candidate.length + (more ? 10 : 0) <= 70);
  assert.ok(wide.some(page => offset >= page.start && offset < page.end));
});
