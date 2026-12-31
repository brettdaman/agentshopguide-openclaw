import { NOT_COVERED, TERMS_NOTICE, kindsReply, readAnswer, readGuide, routesReply, saysUnknownShop, shopsReply } from './answers.js';
import { ShopGuideInputError, countryFrom, kindFrom, shopFrom, shopsFrom, toolsFrom } from './input.js';
export const DEFAULT_BASE_URL = 'https://agentshopguide.com';
const TIMEOUT_MS = 10_000;
const CACHE_MS = 10 * 60_000;
const CACHE_ENTRIES = 50;
const FAILURES = {
    limit_reached: 'The query limit of the shopping guide service is reached. Try again later; do not retry now. Go on with normal web search.',
    unknown_kind: 'The shopping guide service does not know this kind of goods. Leave "kind" out to get the list of kinds, or go on with normal web search.',
    unknown_shop: 'unknown_shop: the shopping guide has no file for this shop. Ask agentshopguide_routes which tool reads it, or go on with normal web search.',
    no_answer: 'The shopping guide service did not answer; go on with normal web search.',
};
const failed = (reason) => ({ ok: false, reason, message: FAILURES[reason] });
/** The plugin setting `baseUrl` cannot be used. */
export class ShopGuideConfigError extends Error {
    name = 'ShopGuideConfigError';
}
/** Whether an address points at this machine; only there plain http is accepted. */
export const isLoopback = (url) => url.hostname === 'localhost' || url.hostname === '[::1]' || /^127(?:\.\d+){3}$/.test(url.hostname);
/** Check the service address: https, or http on this machine, and nothing but a host and an optional path. */
export function serviceBase(value = DEFAULT_BASE_URL) {
    const url = URL.canParse(value) ? new URL(value) : undefined;
    const safe = url && (url.protocol === 'https:' || (url.protocol === 'http:' && isLoopback(url)));
    if (!safe || url.username || url.password || url.search || url.hash)
        throw new ShopGuideConfigError('The agentshopguide setting "baseUrl" must be an https address (http only for this machine) without login, query or fragment. Go on with normal web search.');
    return url.href.replace(/\/+$/, '');
}
/** A mistake in the question or the setting, as an answer: OpenClaw may replace the text of a thrown error by a general one. */
function explained(error) {
    if (error instanceof ShopGuideInputError)
        return { ok: false, reason: 'bad_question', message: error.message };
    if (error instanceof ShopGuideConfigError)
        return { ok: false, reason: 'bad_setting', message: error.message };
    throw error;
}
/** Good answers of this process, for ten minutes at most. Nothing is written to disk. */
class AnswerCache {
    now;
    entries = new Map();
    constructor(now) {
        this.now = now;
    }
    get(key) {
        const entry = this.entries.get(key);
        if (entry && entry.until > this.now())
            return entry.answer;
        this.entries.delete(key);
        return undefined;
    }
    set(key, answer) {
        const [oldest] = this.entries.keys();
        if (this.entries.size >= CACHE_ENTRIES && oldest !== undefined)
            this.entries.delete(oldest);
        this.entries.set(key, { until: this.now() + CACHE_MS, answer });
    }
}
/** The list of shops, only when it is about the kind and the country that were asked for. */
function shopsAbout(kind, country, body) {
    const reply = readAnswer(shopsReply, body);
    return reply?.kind === kind && (country === undefined || reply.country === country) ? reply : undefined;
}
/** One route for each shop asked about and for no other. A shop the reply has no usable route for is unknown. */
function routesFor(shops, body) {
    const reply = readAnswer(routesReply, body), known = new Map(reply?.routes.map(route => [route.shop, route]));
    if (!reply || !shops.some(shop => known.has(shop)))
        return undefined;
    return { ...reply, routes: shops.map(shop => known.get(shop) ?? { shop, use: 'unknown', measured: [] }) };
}
/** The shop file, only when it is about the shop that was asked for, by its own name or by another name it answers to, and names no tool that was not in the question. */
function guideAbout(shop, tools, body) {
    const reply = readGuide(body);
    if (reply?.unrecognisedTools?.some(name => !tools.includes(name)))
        return undefined;
    return reply && [reply.guide.shop, ...reply.guide.aliases ?? []].some(name => name.replace(/^www\./, '') === shop) ? reply : undefined;
}
/** Asks the public AgentShopGuide API: one request per question, never a retry. Sends only the kind and country, the host names, or one host name and the names of the agent's tools. */
export function createClient({ baseUrl, get, timeoutMs = TIMEOUT_MS, now = Date.now }) {
    const cache = new AnswerCache(now);
    async function ask(path, read, signal) {
        const url = `${serviceBase(baseUrl)}/api/v1/${path}`, kept = cache.get(url);
        if (kept !== undefined)
            return kept;
        const deadline = AbortSignal.timeout(timeoutMs);
        let http;
        try {
            http = await get(url, signal ? AbortSignal.any([signal, deadline]) : deadline);
        }
        catch {
            signal?.throwIfAborted(); // The person or the agent stopped this call; that is not the service failing.
            return failed('no_answer');
        }
        if (http.status === 429)
            return failed('limit_reached');
        if (http.status === 400 && path.startsWith('shops?'))
            return failed('unknown_kind');
        if (http.status === 404 && path.startsWith('guide?') && saysUnknownShop(http.body))
            return failed('unknown_shop');
        const reply = http.status === 200 ? read(http.body) : undefined;
        if (reply === undefined)
            return failed('no_answer');
        const answer = { ...reply, terms: TERMS_NOTICE };
        cache.set(url, answer);
        return answer;
    }
    return {
        async shops(input, signal) {
            try {
                const kind = kindFrom(input), country = countryFrom(input);
                if (kind === undefined)
                    return await ask('kinds', body => readAnswer(kindsReply, body), signal);
                const answer = await ask(`shops?kind=${kind}${country ? `&country=${country}` : ''}`, body => shopsAbout(kind, country, body), signal);
                return 'covered' in answer && !answer.covered ? { ...answer, note: NOT_COVERED } : answer;
            }
            catch (error) {
                return explained(error);
            }
        },
        async routes(input, signal) {
            try {
                const shops = shopsFrom(input);
                return await ask(`routes?shops=${shops.join(',')}`, body => routesFor(shops, body), signal);
            }
            catch (error) {
                return explained(error);
            }
        },
        async guide(input, signal) {
            try {
                const shop = shopFrom(input), tools = toolsFrom(input), names = tools.map(encodeURIComponent).join(',');
                return await ask(`guide?shop=${shop}${names && `&tools=${names}`}`, body => guideAbout(shop, tools, body), signal);
            }
            catch (error) {
                return explained(error);
            }
        },
    };
}
