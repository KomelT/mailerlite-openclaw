import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const skill = readFileSync(new URL('../skills/mailerlite-mcp/SKILL.md', import.meta.url), 'utf8');

test('complete reads exhaust pages and guard against cycles', () => {
  assert.match(skill, /follow every page until the schema confirms exhaustion/);
  assert.match(skill, /next cursor or next page/);
  assert.match(skill, /Track all seen cursors.*Stop on a repeated cursor or page/);
  assert.match(skill, /truncation.*partial.*pages and unique records.*why you stopped/);
});

test('pagination does not authorize sends or writes', () => {
  assert.match(skill, /pagination and reporting read-only: never send, test-send, schedule or mutate/);
});
