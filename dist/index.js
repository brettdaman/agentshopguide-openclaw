import { defineToolPlugin } from 'openclaw/plugin-sdk/tool-plugin';
import { jsonResult, textResult } from 'openclaw/plugin-sdk/tool-results';
import { Type } from 'typebox';
import { TERMS_ADDRESS, failure, kindsAnswer, notCoveredAnswer, routesAnswer, shopsAnswer } from './answers.js';
import { DEFAULT_BASE_URL, createClient } from './client.js';
import { guardedGet } from './http.js';
import { MAX_ROUTE_SHOPS, MAX_TOOLS, MAX_TOOL_NAME } from './input.js';
import { GUIDE_DESCRIPTION, TOOLS_DESCRIPTION, shopAnswerText } from './shop-text.js';
/** Tool names agents see. The shopping guide refers to them by these names. */
const SHOPS_TOOL = 'agentshopguide_shops';
const ROUTES_TOOL = 'agentshopguide_routes';
const GUIDE_TOOL = 'agentshopguide_guide';
const configSchema = Type.Object({
    baseUrl: Type.Optional(Type.String({ description: `Address of the AgentShopGuide service. Default ${DEFAULT_BASE_URL}. Https only, except on this machine.` })),
}, { additionalProperties: false });
/** Tools are built again for each turn; one client per service address keeps the short-lived cache between them. */
const clients = new Map();
function clientFor({ config }) {
    const baseUrl = config?.baseUrl, client = clients.get(baseUrl) ?? createClient({ baseUrl, get: guardedGet });
    clients.set(baseUrl, client);
    return client;
}
const USE = 'use: page_reader = plain page fetch; browser = open the page in the browser and read its text; try_browser = the plain reader came back without the product, the browser was not measured; none = no measured tool returned the product, do not open it; unknown = too few reads to say. measured: the tool gave this result in "seen" of "of" reads.';
const TERMS = 'The answer is for the person\'s question now: do not collect or store it.';
const shopsTool = {
    name: SHOPS_TOOL,
    label: 'Shops for a kind of goods',
    description: `Ask the AgentShopGuide service for shops where a kind of goods was found, for a buyer in a country, and which of your tools (plain page fetch or browser) reads each shop. Call it once before searching for a product to buy. Give the country where the buyer is; ask the person when you do not know it. Without a country the answer is for Belgium. Without a kind it lists the kinds and the countries that have shops. No prices and no stock. ${USE} found: a test agent read a matching product there in "seen" of "of" requests. delivers: yes = a source says the shop delivers to that country; unknown = no source says so, check it on the shop's page. listedIn: the country of the shop list that names the shop. covered false = there are no shops for that country; ${ROUTES_TOOL} still works. ${TERMS}`,
    parameters: Type.Object({
        kind: Type.Optional(Type.String({ maxLength: 80, description: 'Kind of goods, for example power_tools. Leave out to get the list. Never put names or other personal details here.' })),
        country: Type.Optional(Type.String({ maxLength: 20, description: 'Country where the buyer is, two letters, for example BE or NL. Leave out only for a buyer in Belgium.' })),
    }, { additionalProperties: false }),
};
const routesTool = {
    name: ROUTES_TOOL,
    label: 'Tool to read each shop',
    description: `Ask the AgentShopGuide service, for up to ${MAX_ROUTE_SHOPS} shops, which of your tools reads their product pages. Call it once for all shops you plan to open. It does not contact the shops. ${USE} ${TERMS}`,
    parameters: Type.Object({
        shops: Type.Array(Type.String({ maxLength: 2048, description: 'Shop host name without a path.' }), { minItems: 1, maxItems: MAX_ROUTE_SHOPS, description: 'Shop host names, all in one call.' }),
    }, { additionalProperties: false }),
};
const guideTool = {
    name: GUIDE_TOOL,
    label: 'Shop file of one shop',
    description: GUIDE_DESCRIPTION,
    parameters: Type.Object({
        shop: Type.String({ maxLength: 2048, description: 'Shop host name without a path.' }),
        tools: Type.Optional(Type.Array(Type.String({ maxLength: MAX_TOOL_NAME }), { maxItems: MAX_TOOLS, description: TOOLS_DESCRIPTION })),
    }, { additionalProperties: false }),
};
/** The shop file as plain text. No answer stays a short JSON answer, as with the other tools. */
async function guideResult(client, input, signal) {
    const answer = await client.guide(input, signal);
    return 'guide' in answer ? textResult(shopAnswerText(answer.guide, answer.asOf, TERMS_ADDRESS, answer.unrecognisedTools), { shop: answer.guide.shop, checked: answer.asOf }) : jsonResult(answer);
}
/** OpenClaw then treats the result as content from the network, for example when an agent writes to memory. */
const network = { resultContentSource: 'network' };
/** AgentShopGuide: three read-only tools that ask the public AgentShopGuide API. */
export default defineToolPlugin({
    id: 'agentshopguide',
    name: 'AgentShopGuide',
    description: 'Shopping guide for agents: which shops sell a kind of goods, which of the agent\'s own tools reads which shop, how to search one shop, and when to stop. Asks the AgentShopGuide service; sends only the kind of goods and the country, the shop host names, or one shop and the names of the agent\'s tools.',
    configSchema,
    tools: tool => [
        tool({ ...shopsTool, workspaceAccess: false, factory: context => ({ ...shopsTool, ...network,
                outputSchema: Type.Union([kindsAnswer, shopsAnswer, notCoveredAnswer, failure]),
                execute: async (_id, input, signal) => jsonResult(await clientFor(context).shops(input, signal)) }) }),
        tool({ ...routesTool, workspaceAccess: false, factory: context => ({ ...routesTool, ...network,
                outputSchema: Type.Union([routesAnswer, failure]),
                execute: async (_id, input, signal) => jsonResult(await clientFor(context).routes(input, signal)) }) }),
        tool({ ...guideTool, workspaceAccess: false, factory: context => ({ ...guideTool, ...network,
                execute: async (_id, input, signal) => guideResult(clientFor(context), input, signal) }) }),
    ],
});
