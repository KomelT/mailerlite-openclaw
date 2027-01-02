#!/bin/sh
set -eu
export HOME=/tmp/fresh OPENCLAW_STATE_DIR=/tmp/fresh/state
export OPENCLAW_GATEWAY_TOKEN=$(node -p 'crypto.randomUUID()')
mkdir -p "$OPENCLAW_STATE_DIR" /tmp/work
cd /tmp
openclaw --version | grep -F 'OpenClaw 2026.12.20 '
echo '{"gateway":{"mode":"local","bind":"loopback"}}' > "$OPENCLAW_STATE_DIR/openclaw.json"
openclaw plugins install /tmp/candidate.tgz --force --accept-capabilities
tar -xOzf candidate.tgz package/package.json > expected.json
node -e 'const p=require(process.env.OPENCLAW_STATE_DIR+"/extensions/mailerlite/package.json");
  if(p.name!=="@komelt/mailerlite" || p.version!==require("./expected.json").version) process.exit(1)'
cat > "$OPENCLAW_STATE_DIR/openclaw.json" <<END
{
  "gateway":{"mode":"local","bind":"loopback","auth":{"mode":"token","token":"$OPENCLAW_GATEWAY_TOKEN"}},
  "plugins":{"entries":{"mailerlite":{"enabled":true}}},
  "agents":{"defaults":{"model":{"primary":"fixture/mock"},"workspace":"/tmp/work","skipBootstrap":true}},
  "models":{"providers":{"fixture":{"baseUrl":"http://127.0.0.1:19002/v1","api":"openai-completions",
    "apiKey":"synthetic-only","models":[{"id":"mock","name":"mock","contextWindow":128000,"maxTokens":4096}]}}},
  "tools":{"deny":["*send_campaign*"],"elevated":{"enabled":false}},
  "mcp":{"servers":{"mailerlite":{"command":"node","args":["/tmp/provider.cjs"],"transport":"stdio","enabled":true}}}
}
END
: > calls
node model.cjs &
openclaw gateway run --bind loopback --port 18789 > gateway.log 2>&1 &
pid=$!
until grep -Fq '[gateway] ready' gateway.log; do kill -0 "$pid"; sleep 1; done
openclaw gateway call skills.status --admin --url ws://127.0.0.1:18789 --token "$OPENCLAW_GATEWAY_TOKEN" --params '{"agentId":"main"}' --json > skills.json
node -e 'const skill=require("./skills.json").skills.find(s=>s.name==="mailerlite-mcp" && s.eligible && s.modelVisible);
  if(!skill) throw Error("ML_SKILL: installed skill unavailable"); console.log(skill.filePath)' > skill-path
openclaw agent --session-id ml-turn --message 'Read the installed MailerLite skill and list synthetic active subscribers to exhaustion.' --timeout 90 --json > turn.json
grep -q TURN_VERIFIED turn.json || { echo 'ML_TURN: inspect model assertions'; exit 1; }
cmp verified calls
echo 'PASS: skill visible, two pages, denied send never reached MCP'
