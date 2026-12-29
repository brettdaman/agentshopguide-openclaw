# Changelog

## 0.3.1 (29 December 2026)

- First public version. The code is under the MIT license; the package is named `@brettdaman/agentshopguide`.
- The README starts with why the plugin exists. No change to the two tools or the guide.

## 0.3.0 (28 December 2026)

- `agentshopguide_shops` takes the buyer's country in two letters. The answer says for each shop whether a source says it delivers there, and says so when there are no shops for the country. Without a country the answer is for Belgium, as before.
- A question that cannot be sent (no host name, too many shops) and a wrong `baseUrl` now come back as a readable answer. Before, OpenClaw could show only "tool execution failed".
- Test results in the guide and the README are those of the version that asks the service.
- Added this changelog, and links to the website, the privacy page and the terms.

## 0.2.0 (28 December 2026)

- The two tools ask the AgentShopGuide service. The package holds no shop data any more.
- New setting `baseUrl`. Needs OpenClaw 2026.12.6 or later.

## 0.1.0 (28 December 2026)

- First version, for internal tests only.
