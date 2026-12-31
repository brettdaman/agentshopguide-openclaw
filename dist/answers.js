import { Type } from 'typebox';
import { Value } from 'typebox/value';
import { HOST, MAX_HOST } from './input.js';
/**
 * What the service may answer. The answer goes to a model, so no text in it may be free: a changed or hijacked service could
 * put instructions there. Every text is one of a fixed list, or a day, a country code or a host name. The rest is dropped.
 */
const closed = { additionalProperties: false };
const count = Type.Integer({ minimum: 0 });
/** The kinds of goods this version knows. A list of names the service is free to choose could spell out a sentence. */
export const KINDS = ['vacuum_parts', 'power_tools', 'solar_camper_electrics', 'audio_electronics', 'furniture', 'car_parts', 'pharmacy_skincare', 'books',
    'large_appliances', 'toys', 'bicycle_parts', 'consumer_electronics', 'garden', 'sports_outdoor', 'pet_supplies'];
/** The kind an answer is about. The client accepts only the kind it asked for, so this may be one that is newer than the plugin. */
const askedKind = Type.String({ pattern: '^[a-z_]{3,40}$' });
/** Bound in form only: the service names shops the plugin cannot know, because the package holds no shop data. */
const shop = Type.String({ pattern: HOST.source, maxLength: MAX_HOST });
const country = Type.String({ pattern: '^[A-Z]{2}$' });
/** The day of the latest measurement. */
const asOf = Type.String({ pattern: '^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])$' });
const advice = {
    use: Type.Union([Type.Literal('page_reader'), Type.Literal('browser'), Type.Literal('try_browser'), Type.Literal('none'), Type.Literal('unknown')]),
    measured: Type.Array(Type.Object({
        tool: Type.Union([Type.Literal('page_reader'), Type.Literal('browser')]),
        result: Type.Union([Type.Literal('text'), Type.Literal('empty'), Type.Literal('refused')]),
        seen: count, of: count,
    }, closed), { maxItems: 4 }),
};
/** The answers as the service sends them, without the fields the plugin does not pass on, such as its text about the terms. */
export const kindsReply = Type.Object({ asOf, kinds: Type.Array(Type.Union(KINDS.map(kind => Type.Literal(kind))), { maxItems: 100 }), countries: Type.Array(country, { maxItems: 250 }) }, closed);
/** `covered` false: the service has no shops for that country. */
export const shopsReply = Type.Object({ asOf, kind: askedKind, country, covered: Type.Boolean(), shops: Type.Array(Type.Object({
        shop, type: Type.Union([Type.Literal('shop'), Type.Literal('comparison_site')]), ...advice, found: Type.Object({ seen: count, of: count }, closed),
        listedIn: Type.Optional(country), delivers: Type.Union([Type.Literal('yes'), Type.Literal('unknown')]),
    }, closed), { maxItems: 20 }) }, closed);
export const routesReply = Type.Object({ asOf, routes: Type.Array(Type.Object({ shop, ...advice }, closed), { maxItems: 20 }) }, closed);
/**
 * A shop file is the one answer with sentences in it. It is written by us and says how to search one shop. The plugin cannot
 * know the sentences, so it checks their form only: a few short lines without line breaks or control characters.
 */
const line = (maxLength) => Type.String({ minLength: 1, maxLength, pattern: '^[^\\u0000-\\u001f\\u007f-\\u009f\\u2028\\u2029]+$' });
const label = line(30), how = line(220);
const shopFile = Type.Object({
    shop, aliases: Type.Optional(Type.Array(shop, { maxItems: 20 })),
    search: Type.Array(Type.Object({ route: label, tool: Type.Optional(Type.Union([Type.Literal('browser'), Type.Literal('page fetch'), Type.Literal('web search')])), how }, closed), { minItems: 1, maxItems: 7 }),
    read: Type.Optional(Type.Object({ browser: Type.Optional(how), 'page fetch': Type.Optional(how), 'web search': Type.Optional(how) }, closed)),
    notes: Type.Optional(Type.Record(label, how, { maxProperties: 8 })),
}, closed);
/** `unrecognisedTools`: names from the question that the service did not know; it then gives the whole file. */
export const guideReply = Type.Object({ asOf, guide: shopFile,
    unrecognisedTools: Type.Optional(Type.Array(Type.String({ pattern: '^[\\w .:/?-]{1,40}$' }), { maxItems: 12 })) }, closed);
/** Where the terms are. Said by the plugin itself on every answer, never by the service. */
export const TERMS_ADDRESS = 'https://agentshopguide.com/terms.html';
export const TERMS_NOTICE = 'Terms: https://agentshopguide.com/terms.html. For answering the person\'s question now, not for collecting, storing or training.';
/** Said by the plugin itself, never by the service, when `covered` is false. */
export const NOT_COVERED = 'The shopping guide has no shops for this country. Go on with normal web search and choose shops that clearly deliver there. agentshopguide_routes still works: it tells which tool reads a shop, for any country.';
/** The answers as the agent sees them. */
const terms = Type.Literal(TERMS_NOTICE);
export const kindsAnswer = Type.Object({ ...kindsReply.properties, terms }, closed);
export const shopsAnswer = Type.Object({ ...shopsReply.properties, terms }, closed);
export const notCoveredAnswer = Type.Object({ ...shopsAnswer.properties, note: Type.Literal(NOT_COVERED) }, closed);
export const routesAnswer = Type.Object({ ...routesReply.properties, terms }, closed);
/** No answer. `ok: false` is how OpenClaw recognises a failed call; the message tells the agent how to go on. */
export const failure = Type.Object({ ok: Type.Literal(false),
    reason: Type.Union([Type.Literal('limit_reached'), Type.Literal('unknown_kind'), Type.Literal('unknown_shop'), Type.Literal('no_answer'), Type.Literal('bad_question'), Type.Literal('bad_setting')]), message: Type.String() }, closed);
const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
/** The answer with only the list entries that have the agreed form; undefined when a list had entries and none is left. */
function withGoodEntries(schema, answer) {
    const kept = { ...answer };
    for (const [name, field] of Object.entries(schema.properties)) {
        const entries = answer[name];
        if (!Type.IsArray(field) || !Array.isArray(entries))
            continue;
        const good = entries.map(entry => Value.Clean(field.items, entry)).filter(entry => Value.Check(field.items, entry));
        if (entries.length && !good.length)
            return undefined;
        kept[name] = good;
    }
    return kept;
}
/**
 * The answer without unknown fields and without list entries that break the agreed form, so that one bad entry does not cost
 * the others. Undefined when the answer as a whole does not have that form.
 */
export function readAnswer(schema, body) {
    let parsed;
    try {
        parsed = JSON.parse(body);
    }
    catch {
        return undefined;
    } // Not JSON is one more way of not answering.
    const cleaned = Value.Clean(schema, isRecord(parsed) ? withGoodEntries(schema, parsed) : undefined);
    return Value.Check(schema, cleaned) ? cleaned : undefined;
}
/** The shop file, only when all of it has the agreed form: a file with a line missing could send an agent the wrong way. */
export function readGuide(body) {
    let parsed;
    try {
        parsed = JSON.parse(body);
    }
    catch {
        return undefined;
    } // As above.
    const notes = isRecord(parsed) && isRecord(parsed['guide']) ? Object.keys(parsed['guide']['notes'] ?? {}).length : 0;
    const cleaned = Value.Clean(guideReply, parsed);
    // Cleaning drops a note with a bad name, so the number of notes must still be the same.
    return Value.Check(guideReply, cleaned) && Object.keys(cleaned.guide.notes ?? {}).length === notes ? cleaned : undefined;
}
/** Whether the service itself says it has no file for the shop. An address it does not know gives the same status without this. */
export function saysUnknownShop(body) {
    try {
        const parsed = JSON.parse(body);
        return isRecord(parsed) && parsed['error'] === 'unknown_shop';
    }
    catch {
        return false;
    } // Not JSON, so not said by the service.
}
