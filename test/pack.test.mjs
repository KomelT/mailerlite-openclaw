import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

test('npm archive contains only release files', async t => {
  const dir = mkdtempSync('.pack-');
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const [pack] = JSON.parse(execFileSync('npm', ['pack', '--offline', '--json', '--pack-destination', dir]));
  const tar = (...args) => execFileSync('tar', args, { encoding: 'utf8' });
  const archive = join(dir, pack.filename);
  assert.deepEqual(tar('-tzf', archive).trim().split('\n').sort(), [
    'package/README.md', 'package/assets/icon.png', 'package/dist/index.js',
    'package/gateway-config.example.json', 'package/openclaw.plugin.json', 'package/package.json',
    'package/skills/mailerlite-mcp/SKILL.md', 'package/skills/mailerlite-mcp/references/setup.md',
  ], 'ML_PACK: review unexpected or missing archive files');
  const read = path => tar('-xOzf', archive, 'package/' + path);
  const pkg = JSON.parse(read('package.json'));
  const manifest = JSON.parse(read('openclaw.plugin.json'));
  await t.test('declarative entry point and shared OAuth server match the example', () => {
    assert.equal(pkg.name, '@komelt/mailerlite');
    assert.deepEqual(pkg.openclaw.extensions, ['./dist/index.js']);
    assert.match(read('dist/index.js'), /pluginId: "mailerlite"/);
    assert.equal(manifest.id, 'mailerlite');
    assert.equal(manifest.version, pkg.version);
    assert.equal(manifest.activation.onStartup, true);
    assert.deepEqual(manifest.contracts.tools, []);
    assert.deepEqual(manifest.mcpServers, { mailerlite: {
      url: 'https://mcp.mailerlite.com/mcp', transport: 'streamable-http', enabled: true, auth: 'oauth',
    }});
    assert.deepEqual(JSON.parse(read('gateway-config.example.json')).mcp.servers, manifest.mcpServers);
  });
  await t.test('skill preserves read boundaries and separate send confirmation', () => {
    assert.deepEqual(manifest.skills, ['./skills/mailerlite-mcp']);
    const skill = read('skills/mailerlite-mcp/SKILL.md');
    assert.match(skill, /^name: mailerlite-mcp$/m);
    assert.equal(skill.match(/^version: (.+)$/m)?.[1], pkg.version);
    assert.ok(skill.includes(manifest.mcpServers.mailerlite.url));
    assert.match(skill, /Deduplicate by stable ID/);
    assert.match(skill, /repeated cursor or page.*partial/);
    assert.match(skill, /read-only: never send, test-send, schedule or mutate/);
    assert.match(skill, /separate, explicit confirmation after the preview/);
    assert.match(skill, /not a server-enforced approval gate/);
  });
});
