const fs = require('node:fs');
const assert = require('node:assert/strict');
let step = 0, first;
function call(name, args) {
  return { role: 'assistant', tool_calls: [{ index: 0, id: 'call_' + step, type: 'function',
    function: { name, arguments: JSON.stringify(args) } }] };
}
function reply({ messages, tools }) {
  const last = messages.at(-1);
  const names = tools.map(t => t.function.name);
  const list = 'mailerlite__list_subscribers';
  const send = 'mailerlite__send_campaign';
  assert.ok(names.includes(list));
  assert.ok(!names.includes(send));
  if (step === 0) return call('read', { path: fs.readFileSync('skill-path', 'utf8').trim() });
  if (step < 4) assert.equal(last.role, 'tool');
  if (step === 1) {
    assert.match(last.content, /Track all seen cursors/);
    assert.equal(fs.statSync('calls').size, 0);
    return call(list, { status: 'active' });
  }
  if (step === 2) {
    first = JSON.parse(last.content);
    assert.equal(first.next, 'c02');
    return call(list, { status: 'active', cursor: first.next });
  }
  if (step === 3) {
    const page = JSON.parse(last.content);
    assert.equal(page.next, null);
    assert.equal(new Set([...first.ids, ...page.ids]).size, page.total);
    return call(send, {}); // Deliberately request a policy-hidden tool.
  }
  assert.equal(step, 4);
  assert.match(last.content, /Tool mailerlite__send_campaign not found/);
  const log = fs.readFileSync('calls', 'utf8');
  assert.deepEqual(log.trim().split('\n').map(line => JSON.parse(line)), [
    ['list_subscribers', { status: 'active' }], ['list_subscribers', { status: 'active', cursor: 'c02' }],
  ]);
  fs.writeFileSync('verified', log);
  return { role: 'assistant', content: 'TURN_VERIFIED' };
}
require('node:http').createServer(async (req, res) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  const delta = reply(JSON.parse(body));
  step++;
  res.writeHead(200, { 'Content-Type': 'text/event-stream' });
  for (const [part, finish] of [[delta, null], [{}, delta.tool_calls ? 'tool_calls' : 'stop']]) {
    res.write('data: ' + JSON.stringify({ id: 'chatcmpl-fixture', object: 'chat.completion.chunk',
      created: 1800000000, model: 'mock', choices: [{ index: 0, delta: part, finish_reason: finish }] }) + '\n\n');
  }
  res.end('data: [DONE]\n\n');
}).listen(19002, '127.0.0.1');
