# KreativReason Hyperion Delivery Hub (Buzz Plugin)

- **Source of truth:** `kr-hyperion` (`main` branch, `buzz-plugin/hyperion-delivery/`)
- **Client install URL:** https://github.com/Cynthia427/kr-buzz-plugins

## Zero-Config Setup

Install the plugin in Buzz Desktop from `https://github.com/Cynthia427/kr-buzz-plugins`.
Leave Channel ID and Client Slug blank — the plugin automatically:

1. Resolves the active community's `#qa-review` channel UUID from `session.channels.list()`.
2. Signs in via Buzz-native kind-30315 auth and loads `/v1/portal/{slug}/board`.
3. Uses the server-pinned `board.assistant_pubkey` as the sole verified identity for `@Zeus`, `@Chanel`, or `@Sol` (`watchBuzzReply` accepts replies only from that pubkey; if unconfigured, live mentions fail closed with `noAssistantConfigured` and never fall back to name lookup).

## Reviewing a ticket

Open a card in Ready to Test to see its latest recordings. Where available, choose Before, After, Staging or Screenshots. The board refreshes on open, when you return to Buzz and once a minute while visible.

Choose Approve for Production to record acceptance. Approved cards wait for release. Live means the release was confirmed. To request changes, describe the issue, add evidence and confirm the summary. If a link is rejected, upload the file directly. If a review is on hold, send the ticket number to the assistant in Buzz.

## Tests

```bash
node --check buzz-plugin/hyperion-delivery/plugin.js
node --test buzz-plugin/hyperion-delivery/plugin.test.mjs
```
