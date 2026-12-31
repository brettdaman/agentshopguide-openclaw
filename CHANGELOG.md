# Changelog

## 0.4.0 (31 December 2026)

- New tool `agentshopguide_guide`. It gives the shop file of one shop: how to find products there, what each tool gets there, what the shop's own rules say, and the traps on its pages. If the agent names its tools, the answer leaves out the others. If a name is not recognised, the agent gets the whole file, and the first line says so.
- The names of the agent's tools are sent to the service, but only with this tool and only when the agent gives them.
- A shop file has sentences written by us, so it is not limited to fixed words like the other answers (see 0.3.2). The plugin accepts it only as a few short lines about the shop that was asked for, and OpenClaw marks it as content from the network.
- The guide tells the agent when to ask for a shop file, and allows a snapshot or a script on a page when the shop file says the page needs it. No change to `agentshopguide_shops` and `agentshopguide_routes`.

## 0.3.2 (29 December 2026)

- The agent no longer sees any text that the service can write freely. The service used to send a line about the terms of use, and that line went to the agent as it was. If someone had taken over the service, they could have put instructions for your agent there. The plugin now ignores that line and gives a fixed sentence of its own.
- Every other text in an answer must be a value from a fixed list, a date, a country code or a shop's host name. An entry with anything else in it is left out; the rest of the answer still arrives.
- An answer about another kind of goods, country or shop than the one asked for is not used.
- The list of kinds shows only kinds that this version of the plugin knows.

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
