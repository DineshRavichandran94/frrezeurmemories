import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from '@e965/xlsx';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-characters-long';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-at-least-32-characters-long';

const [{ leadTemplateBuffer, stageKeys }, { leadStatuses }] = await Promise.all([
  import('../src/services/lead-order.js'),
  import('../src/services/lead-order.js')
]);

test('lead template contains every required import field', () => {
  const buffer = leadTemplateBuffer();
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].customerName, '');
  assert.equal(rows[0].mobile, '');
  assert.equal(rows[0].requiredProduct, '');
  assert.equal(rows[0].leadSource, '');
});

test('lead and order stage catalogs contain expected workflow values', () => {
  assert.ok(leadStatuses.includes('Order Confirmed'));
  assert.ok(leadStatuses.includes('Converted'));
  assert.deepEqual(stageKeys.slice(0, 3), [
    'impression_appointment', 'drying_process', 'painting_work'
  ]);
  assert.equal(stageKeys.at(-1), 'order_delivered');
});
