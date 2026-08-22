import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  closeChatReport,
  getChatReportSnapshot,
  openChatReport,
  subscribeChatReport,
} from './chatReportStore.js';

test('报告状态在打开和关闭时同步通知所有消费者', () => {
  closeChatReport({ quiet: true });
  const states = [];
  const unsubscribe = subscribeChatReport(() => states.push(getChatReportSnapshot()));

  openChatReport('2025-09');
  assert.deepEqual(getChatReportSnapshot(), {
    open: true,
    month: '2025-09',
    quiet: false,
  });

  closeChatReport({ quiet: true });
  assert.deepEqual(getChatReportSnapshot(), {
    open: false,
    month: null,
    quiet: true,
  });
  assert.equal(states.length, 2);
  unsubscribe();
});

test('重复打开同一个月份不会制造多余状态通知', () => {
  closeChatReport({ quiet: true });
  let notifications = 0;
  const unsubscribe = subscribeChatReport(() => { notifications += 1; });

  openChatReport('2026-01');
  openChatReport('2026-01');

  assert.equal(notifications, 1);
  unsubscribe();
  closeChatReport({ quiet: true });
});
