const fs = require('node:fs');
require('node:readline').createInterface({ input: process.stdin }).on('line', line => {
  const { method, id, params } = JSON.parse(line);
  if (id == null) return;
  let result = {};
  if (method === 'initialize') result = {
    protocolVersion: params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'mock', version: '1' },
  };
  if (method === 'tools/list') result.tools = ['list_subscribers', 'send_campaign'].map(name => ({
    name, description: name + '; next null means exhausted',
    inputSchema: { type: 'object', properties: name === 'list_subscribers'
      ? { cursor: { type: 'string' }, status: { type: 'string' } } : {} },
  }));
  if (method === 'tools/call') {
    fs.appendFileSync('/tmp/calls', JSON.stringify([params.name, params.arguments]) + '\n');
    const page = params.arguments.cursor === 'c02'
      ? { ids: ['A', 'B'], next: null, total: 2 } : { ids: ['A'], next: 'c02', total: 2 };
    result.content = [{ type: 'text', text: JSON.stringify(page) }];
  }
  console.log(JSON.stringify({ jsonrpc: '2.0', id, result }));
});
