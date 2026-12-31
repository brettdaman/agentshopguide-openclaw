# AgentShopGuide for OpenClaw

I built this because my own agents kept getting shopping wrong without telling me. I would ask one to find a product. Some of its calls to webshops failed or came back empty, it said nothing about that, and the answer it gave me looked fine and was wrong.

So I started measuring which shops an agent can actually read, and with which of its tools. This plugin gives your agent that knowledge before it starts looking: which shops sell that kind of goods, which of its own tools can read which shop, which shops bots cannot read, how to search one shop, and when to stop looking. It has shops for buyers in Belgium and the Netherlands.

In tests with 50 shopping requests, an agent needed 27.1 tool calls per request without the guide and 17.6 with it. It found the product in 47 requests without the guide and in 48 with it. All those requests were for buyers in Belgium, and they used the same service through a small script, not yet through this plugin. Shop files are newer and were not part of those tests.

## Install

You need OpenClaw 2026.12.6 or later.

```bash
openclaw plugins install @brettdaman/agentshopguide
```

OpenClaw shows what the plugin adds and asks you to accept it. A running gateway loads the plugin without a restart. Start a new conversation and ask, for example: "Where can I buy a cordless drill in Belgium?"

Your agent also needs web search, `web_fetch` and preferably the `browser` tool. The plugin does not provide those.

## What it adds

- **The skill `agentshopguide`**: the shopping guide. The agent reads it before it looks for a product.
- **The tool `agentshopguide_shops`**: lists up to 8 shops for a kind of goods, such as `power_tools`, and the buyer's country, such as `BE` or `NL`. It gives the tool that reads each shop and whether a source says the shop delivers to that country. Without a country the answer is for Belgium. Without a kind it lists the kinds and countries.
- **The tool `agentshopguide_routes`**: says for up to 12 shop host names which tool to use: `page_reader`, `browser`, `try_browser`, `none` or `unknown`.
- **The tool `agentshopguide_guide`**: gives the shop file of one shop. That is a short text that says, per tool, which door is open, which is closed, and the way around. If the agent names its tools, the answer leaves out the others. There is no file for every shop; for the rest the answer is `unknown_shop`.

We checked each shop on the date in its file, from one network. It may be different for you, and it is not a guarantee. Where a line is about what a shop allows, it gives the shop's own rule and names the source, such as robots.txt.

For a country without shops the first tool says so; the second tool works for shops in any country. We did not test deliveries.

The plugin does not give prices or stock, and it does not log in, fill baskets or buy anything.

## What it sends

The tools ask the AgentShopGuide service at **agentshopguide.com**, once per question. The plugin contacts no other host.

| Tool | What it sends |
|---|---|
| `agentshopguide_shops` | the kind of goods and the buyer's country, or nothing when it asks for the lists |
| `agentshopguide_routes` | the shop host names, without page addresses |
| `agentshopguide_guide` | one shop host name and, if the agent gives them, the names of its tools |

- It does not send your conversation, product names or search words, and it has no telemetry.
- It adds no name, key, cookie or other identifier. As with any web request, the service sees your IP address and OpenClaw's standard HTTP headers. What the service records is on its [privacy page](https://agentshopguide.com/feedback-terms.html).
- A shop file is a text from the service. The plugin checks its form (a few short lines), not what it says, and OpenClaw marks it as content from the network. The answers of the other two tools hold only fixed words, numbers, dates and host names.
- It keeps answers in memory for at most 10 minutes and writes nothing to disk. Your agent's own conversation history does keep tool answers, like those of every tool.

## Limits

For one internet address the service accepts 20 questions per minute and 200 per day, about at most 4 different kinds of goods and 60 different shops per day, and gives at most 6 different shop files per day. The same kind for another country counts again. Agents behind the same address share these limits. When a limit is reached or the service does not answer within 10 seconds, the plugin does not try again and the agent goes on with normal web search.

## Terms

The data is under the [terms of use](https://agentshopguide.com/terms.html). In short: these are our own measurements, without a guarantee that they are correct or current. Use an answer for the question at hand. Do not collect the data in bulk, store it beyond the conversation, pass it on or use it to train AI models.

## Settings

There is one, and you normally do not need it. `baseUrl` sends the questions to another server, for example your own test server. It must be an https address; http works only for the machine OpenClaw runs on.

```bash
openclaw config set plugins.entries.agentshopguide.config.baseUrl http://localhost:18080
openclaw config unset plugins.entries.agentshopguide.config.baseUrl
```

**One agent only.** The plugin works for every agent on the gateway. To keep the tools from an agent, add them to its deny list. This replaces a deny list that agent already has:

```bash
openclaw config set agents.entries.<agent>.tools.deny '["agentshopguide_shops","agentshopguide_routes","agentshopguide_guide"]' --strict-json
```

**The tools do not appear.** With the tool profile `minimal`, `coding` or `messaging`, add the three tool names to `tools.alsoAllow`. If the agent's workspace already has a skill named `agentshopguide`, that one is used instead of the plugin's.

## Remove

```bash
openclaw plugins uninstall agentshopguide
```

If you install it again later, also run `openclaw plugins enable agentshopguide`: OpenClaw remembers that you removed it and keeps it switched off.

## License

The plugin's code is under the MIT license, see `LICENSE`. The license does not cover the answers of the service: those are under the terms of use above.
