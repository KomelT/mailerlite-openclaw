# MailerLite for OpenClaw

This package connects the official MailerLite MCP server to OpenClaw 2026.12.5 through **one shared Gateway OAuth connection**. A Gateway administrator connects the intended MailerLite organization once; users on that Gateway can then use the connector without individual MailerLite sign-ins, wherever their OpenClaw agent and session policies permit it.

The package does not filter the MailerLite MCP tool catalog. This includes editing and sending operations **when** the official MCP server exposes them and the connected MailerLite account's role and OAuth grant permit them. OpenClaw policy can further limit individual users, agents, or sessions. The bundled skill instructs the agent to present a preview and ask for separate, explicit confirmation before each actual send, test send, or scheduling operation. That is agent guidance, not server-side enforcement.

A Gateway administrator connects MailerLite through OpenClaw's built-in sign-in: open **Settings → Plugins → MailerLite → Accounts → Sign in** and grant access to the intended organization in MailerLite. OpenClaw owns the callback and credentials. See the [setup guide](skills/mailerlite-mcp/references/setup.md) for callback requirements and how to verify the connection without making changes.

An existing `mcp.servers.mailerlite` entry replaces the package's complete declaration. Review it for old filters, per-requester identity settings, or other overrides. [`gateway-config.example.json`](gateway-config.example.json) is a merge fragment, not a replacement Gateway configuration. This package does not alter Gateway access policy or migrate individual credentials; do not activate the standalone personal-mode skill alongside it for the same connector.
