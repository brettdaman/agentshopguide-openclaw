import { Type } from 'typebox';
import { Value } from 'typebox/value';
/**
 * What the service may answer. Every text is bound to a narrow form, because the answer goes to a model: a changed or
 * hijacked service cannot pass free text off as shop data. Fields that are not named here are dropped.
 */
const closed = { additionalProperties: false };
const count = Type.Integer({ minimum: 0 });
const shop = Type.String({ pattern: '^(?:[a-z0-9-]+\\.)+[a-z][a-z0-9-]*$', maxLength: 253 });
const kindName = Type.String({ pattern: '^[a-z_]{3,40}$' });
const country = Type.String({ pattern: '^[A-Z]{2}$' });
/** On every answer: the day of the latest measurement and where the terms of use are, or one line about them. */
const header = { asOf: Type.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' }), terms: Type.String({ maxLength: 500 }) };
const advice = {
    use: Type.Union([Type.Literal('page_reader'), Type.Literal('browser'), Type.Literal('try_browser'), Type.Literal('none'), Type.Literal('unknown')]),
    measured: Type.Array(Type.Object({
        tool: Type.Union([Type.Literal('page_reader'), Type.Literal('browser')]),
        result: Type.Union([Type.Literal('text'), Type.Literal('empty'), Type.Literal('refused')]),
        seen: count, of: count,
    }, closed), { maxItems: 4 }),
};
export const kindsAnswer = Type.Object({ ...header, kinds: Type.Array(kindName, { maxItems: 100 }), countries: Type.Array(country, { maxItems: 250 }) }, closed);
/** `covered` false: the service has no shops for that country. */
export const shopsAnswer = Type.Object({ ...header, kind: kindName, country, covered: Type.Boolean(), shops: Type.Array(Type.Object({
        shop, type: Type.Union([Type.Literal('shop'), Type.Literal('comparison_site')]), ...advice, found: Type.Object({ seen: count, of: count }, closed),
        listedIn: Type.Optional(country), delivers: Type.Union([Type.Literal('yes'), Type.Literal('unknown')]),
    }, closed), { maxItems: 20 }) }, closed);
/** Said by the plugin itself, never by the service, when `covered` is false. */
export const NOT_COVERED = 'The shopping guide has no shops for this country. Go on with normal web search and choose shops that clearly deliver there. agentshopguide_routes still works: it tells which tool reads a shop, for any country.';
export const notCoveredAnswer = Type.Object({ ...shopsAnswer.properties, note: Type.Literal(NOT_COVERED) }, closed);
export const routesAnswer = Type.Object({ ...header, routes: Type.Array(Type.Object({ shop, ...advice }, closed), { maxItems: 20 }) }, closed);
/** No answer. `ok: false` is how OpenClaw recognises a failed call; the message tells the agent how to go on. */
export const failure = Type.Object({ ok: Type.Literal(false),
    reason: Type.Union([Type.Literal('limit_reached'), Type.Literal('unknown_kind'), Type.Literal('no_answer'), Type.Literal('bad_question'), Type.Literal('bad_setting')]), message: Type.String() }, closed);
/** The answer without unknown fields, or undefined when it does not have the agreed form. */
export function readAnswer(schema, body) {
    let parsed;
    try {
        parsed = JSON.parse(body);
    }
    catch {
        return undefined;
    } // Not JSON is one more way of not answering.
    const cleaned = Value.Clean(schema, parsed);
    return Value.Check(schema, cleaned) ? cleaned : undefined;
}
