/** Most shops one route question may name. */
export const MAX_ROUTE_SHOPS = 12;
const MAX_ECHO = 60;
/** The host names the service accepts; one bad name would make it refuse the whole question. */
export const HOST = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])$/;
export const MAX_HOST = 100;
/** The agent asked something these tools cannot answer. The message says what to send instead. */
export class ShopGuideInputError extends Error {
    name = 'ShopGuideInputError';
}
const quote = (value) => JSON.stringify(value.length > MAX_ECHO ? `${value.slice(0, MAX_ECHO)}…` : value);
function fields(input) {
    if (input === undefined || input === null)
        return {};
    if (typeof input !== 'object' || Array.isArray(input))
        throw new ShopGuideInputError('Send the arguments as an object.');
    return input;
}
/** The kind of goods asked for, as the service writes it; undefined asks for the list of kinds. */
export function kindFrom(input) {
    const { kind } = fields(input);
    if (kind === undefined || kind === null)
        return undefined;
    if (typeof kind !== 'string')
        throw new ShopGuideInputError('"kind" must be a text, for example "power_tools".');
    if (!kind.trim())
        return undefined;
    const wanted = kind.trim().toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_+|_+$/g, '');
    if (!/^[a-z_]{3,40}$/.test(wanted))
        throw new ShopGuideInputError(`${quote(kind)} is not a kind of goods. Leave "kind" out to get the list.`);
    return wanted;
}
/** The buyer's country in two capital letters; undefined leaves the choice to the service, which then answers for Belgium. */
export function countryFrom(input) {
    const { country } = fields(input);
    if (country === undefined || country === null)
        return undefined;
    if (typeof country !== 'string')
        throw new ShopGuideInputError('"country" must be two letters, for example "BE".');
    if (!country.trim())
        return undefined;
    const code = country.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code))
        throw new ShopGuideInputError(`${quote(country)} is not a country code. Send two letters, for example "BE" or "NL".`);
    return code;
}
/** The bare host of a host name or web address: lower case, without www. Path and query are dropped, so they are never sent. */
export function hostOf(value) {
    if (typeof value !== 'string' || !value.trim())
        throw new ShopGuideInputError('Each shop must be a host name, without a path.');
    const text = value.trim(), address = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`;
    const url = URL.canParse(address) ? new URL(address) : undefined;
    const host = url?.hostname.replace(/^www\./, '').replace(/\.$/, '') ?? '';
    if (!url || !/^https?:$/.test(url.protocol) || !HOST.test(host) || host.length > MAX_HOST)
        throw new ShopGuideInputError(`${quote(text)} is not a shop host name.`);
    return host;
}
/** The shops asked about, each once. */
export function shopsFrom(input) {
    const { shops } = fields(input);
    if (!Array.isArray(shops) || !shops.length)
        throw new ShopGuideInputError(`"shops" must be a list of 1 to ${MAX_ROUTE_SHOPS} shop host names.`);
    if (shops.length > MAX_ROUTE_SHOPS)
        throw new ShopGuideInputError(`${shops.length} shops is too many: send at most ${MAX_ROUTE_SHOPS} per call.`);
    return [...new Set(shops.map(hostOf))];
}
/** Most tools one question may name, and the length of a name. */
export const MAX_TOOLS = 12;
export const MAX_TOOL_NAME = 40;
/** The one shop asked about. */
export const shopFrom = (input) => hostOf(fields(input)['shop']);
/** The names of the agent's tools as the service takes them. A name it cannot take is shortened or gets a ? for a character, never a reason to refuse. */
export function toolsFrom(input) {
    const { tools } = fields(input);
    if (!Array.isArray(tools))
        return [];
    const names = tools.filter(name => typeof name === 'string').flatMap(name => name.split(','))
        .map(name => name.trim().replace(/[^\w .:/-]/g, '?').slice(0, MAX_TOOL_NAME).trim()).filter(Boolean);
    return [...new Set(names)].slice(0, MAX_TOOLS);
}
