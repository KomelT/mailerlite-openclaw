// dist/index.js
import { defineFeatureContract } from "openclaw/plugin-sdk/feature-contract";
import { defineFeaturePlugin } from "openclaw/plugin-sdk/feature-plugin";
var index_default = defineFeaturePlugin({
  contract: defineFeatureContract({ pluginId: "mailerlite", operations: {}, events: {} }),
  name: "MailerLite",
  description: "Official MailerLite MCP access for Gateway users through one shared organization OAuth connection.",
  setup: () => ({})
});
export {
  index_default as default
};
