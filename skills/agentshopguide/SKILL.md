---
name: agentshopguide
description: For buyers in Belgium or the Netherlands - find where to buy a product online with few tool calls - which shops sell that kind of goods, which of your tools reads which shop, which shops cannot be read by bots, how to read a shop page in the browser, when to stop. Use when someone asks to find, compare or buy a product or a spare part, asks which one to get, or asks where something is sold or cheapest.
---
This is the shopping guide. Three tools go with it: they ask the AgentShopGuide service which shops to try, which of your tools reads each shop, from measured page reads, and how to search one shop. In 50 test requests a guide with this same service brought the tool calls down from 27.1 to 17.6 per request. Shop files are newer and were not part of that test. Follow it; where it is wrong for a request, use your judgement and say what you did.

The service data is under the terms at https://agentshopguide.com/terms.html: for answering the person's question now, not for collecting, storing or training.

Budget: about 20 tool calls in total.

## Order of work
1. Fix the exact product first (model and variant). If the person asked "which one", spend at most 2 searches and 2 page reads on choosing, then look up that one model only.
2. Call `agentshopguide_shops` once with `{"kind": "<kind>", "country": "<country>"}`. It lists shops where that kind of goods was found and which tool reads each.
   `country` is where the buyer is, in two letters, for example BE or NL. If you do not know it, ask the person. Without a country the answer is for Belgium.
   Kinds: vacuum_parts, power_tools, solar_camper_electrics, audio_electronics, furniture, car_parts, pharmacy_skincare, books, large_appliances, toys, bicycle_parts, consumer_electronics, garden, sports_outdoor, pet_supplies.
3. Web search, one at a time, at most 3. Take product page links from the results. Results often show a shop's offer already; you may quote it as "seen in search results, not opened".
   If web search itself fails (HTTP 429 or quota), repeat it once. If it still fails, search in the browser instead and take product page links from there.
4. For shops from the search results that step 2 did not list, call `agentshopguide_routes` once with `{"shops": ["<host>", "<host>"]}`, all of them together, at most 12. Then read the product page at each shop once, with the tool given for it.
5. Stop as soon as you have read the same model at 4 shops, or the budget is used. Then answer.

## Shop files: how to search one shop
A shop file says, for one shop and for each tool, which door is open, which is closed, and the way around.
- Ask for it before you visit a shop: call `agentshopguide_guide` with `{"shop": "<host>", "tools": ["browser", "page fetch", "web search"]}`. Name only the tools you have; the answer then leaves out the rest.
- If the person named the shops, start here instead of with step 2.
- For that shop, follow the file where it says something else than this guide or `agentshopguide_routes`. It may send you to the shop's own search, or give an address pattern to fill in.
- One shop per call, and only shops you are about to open: you can get 6 different shop files per day.
- `checked` is the day we last checked the shop. Pages change, and a shop may answer you differently. If a line turns out wrong, say so and go on without it.
- `unknown_shop`: there is no file for that shop. Use `agentshopguide_routes` as in step 4. Any other `"ok": false` here: go on without the file; the routes you already have still count.

## What costs calls and returns nothing
- A shop's own search page, unless its shop file sends you there. It rarely returns results to your tools and many shops close it to bots. Get product page links from web search instead.
- A search engine (Bing, DuckDuckGo, Google) opened with the plain page reader. It returned result links in 2 of 34 tries.
- Guessed addresses. Only open links you got from a search result, from a page you read or from a pattern in a shop file.
- The same page with both tools.
- A second try at a shop that came back empty or refused.

## What the tools answer
- `page_reader`: read the page with the plain page reader (web_fetch).
- `browser`: go straight to the browser; the plain reader returns these pages without the product.
- `try_browser`: the plain reader came back without the product and the browser was not measured. Go straight to the browser, once.
- `none`: no measured tool returned the product. Do not open the shop; name it so the person can look there.
- `unknown`: too few reads to say. Try the plain page reader once; if the product is not in the text, the browser once; then move on.
- `type` `comparison_site`: the site lists offers of several shops. It is a place to look, not a seller.
- `delivers`: `yes` when a source says the shop delivers to the buyer's country. `unknown`: no source says so; check it on the shop's page before you recommend the shop. `listedIn` is the country of the shop list that names the shop, not always where the company is.
- `covered` false: there are no shops for that country. Choose shops from the search results that clearly deliver there. `agentshopguide_routes` still works, for any country.
- `"ok": false`: no answer, unless the reason is `unknown_shop`. Do not call the tool again for this request. Go on with web search and treat every shop as `unknown`.
- Ask only for this request. Do not go through all kinds, countries or long lists of shops.

## How to use the browser
- Use ONE tab, with a label of your own for this request (for example the product name plus a few random letters), so it cannot collide with another conversation's tab.
- `open` the first address with that label, then `text` on that tab (selector `body`, maxChars 6000) to read it.
- For every next page: `navigate` that same tab, then one `text` call.
- `open` and `navigate` alone return no readable page text. Do not open several tabs at once.
- No screenshots, snapshots or scripts on the page, unless the shop file for that shop says the page needs it: a button to press, a field to type in, or prices in the page's data. Close the tab when you are done.

## Rules
- A refusal (403, "access denied", "toegang geweigerd", a robot check) is that shop's answer. Do not retry it with the other tool, another address, a different client name, the shell or any other way in. List the shop under "could not read" and move on.
- Never present a similar product as the requested one. Check model, size, colour and pack contents. On a marketplace, say who the seller is, or that you could not see it.
- In the reply, say what you read on the shop's own page, what you only saw in search results, and which shops you could not read, so the person can check those themselves.
- No logins, baskets or checkouts. No personal details in search words.
