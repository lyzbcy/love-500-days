import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chatByDay } from '../chatStats.js';
import {
  RELATIONSHIP_END,
  RELATIONSHIP_START,
  buildRelationshipInsights,
} from './chatInsights.js';

test('500 天区间使用 2025-04-09 至 2026-08-21', () => {
  assert.equal(RELATIONSHIP_START, '2025-04-09');
  assert.equal(RELATIONSHIP_END, '2026-08-21');
});

test('500 天区间统计只使用真实逐日记录', () => {
  const insights = buildRelationshipInsights(chatByDay);

  assert.equal(insights.calendarDays, 500);
  assert.equal(insights.total, 92_698);
  assert.equal(insights.me, 50_834);
  assert.equal(insights.her, 41_864);
  assert.equal(insights.activeDays, 499);
  assert.deepEqual(insights.missingDates, ['2026-03-21']);
});

test('聊天年轮生成 17 张按时间排序的月份纸条', () => {
  const { months } = buildRelationshipInsights(chatByDay);

  assert.equal(months.length, 17);
  assert.equal(months[0].key, '2025-04');
  assert.deepEqual([months[0].me, months[0].her], [2_426, 1_983]);
  assert.equal(months.at(-1).key, '2026-08');
  assert.deepEqual([months.at(-1).me, months.at(-1).her], [2_929, 2_684]);
  assert.equal(months.reduce((sum, month) => sum + month.total, 0), 92_698);
});
