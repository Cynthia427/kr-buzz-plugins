# KreativReason Hyperion Delivery Hub (Buzz Plugin)

- **Source of truth:** `kr-hyperion` (`main` branch, `buzz-plugin/hyperion-delivery/`)
- **Client install URL:** https://github.com/Cynthia427/kr-buzz-plugins

## Connect a board

Install or update Delivery Hub in Buzz Desktop from [the plugin repository](https://github.com/Cynthia427/kr-buzz-plugins). Client users see their own board. They can keep their existing client slug and portal key. The plugin resolves the active community’s QA channel and uses the assistant identity provided by the board.

### KR admins

1. Sign in to [Mission Control](https://hyperion-control-plane-cneo54h3jq-ew.a.run.app/ui) with your KR Google account. Select **Delivery Hub** and **Create device key**.
2. Copy the key once. In Buzz, open **Settings → Plugins → Delivery Hub** and save it under **KR board access**. Keep your existing client settings.
3. Reopen Delivery Hub. Choose **LeadTunnel**, **Autopilot** or **VivaVolt** at the top. Switching boards clears the previous ticket and search. Use the matching Buzz community for chat.

Delivery Hub 2.5.1 opens the board for the current community and remembers an admin’s explicit choice separately for each community and viewer. Chat stays in the project’s own community. KR access requires a connected device. The client sign-in flow cannot grant admin access. A signed media link expires within an hour and never contains a reusable board key.

Each connection belongs to one admin and their Buzz identity. Buzz stores the key separately from plugin settings and sends it only to the Hyperion board sign-in route. To revoke access, choose **Disconnect** next to the device in Mission Control. Remove the saved key from Buzz before using the client key again.

### Board indicators

The four dots check the plugin version, the active chat channel, the assigned assistant and the board connection, in that order. Hover over a dot for details. These checks do not confirm a ticket approval or a deployment.

## Reviewing a ticket

Open a card in Ready to Test to see its latest recordings. Where available, choose Before, After, Staging or Screenshots. The board refreshes on open, when you return to Buzz and once a minute while visible.

Choose Approve for Production to record acceptance. Approved cards wait for release. Live means the release was confirmed. To request changes, describe the issue, add evidence and confirm the summary. If a link is rejected, upload the file directly. If a review is on hold, send the ticket number to the assistant in Buzz.

## Tests

```bash
node --check buzz-plugin/hyperion-delivery/plugin.js
node --test buzz-plugin/hyperion-delivery/plugin.test.mjs
```
