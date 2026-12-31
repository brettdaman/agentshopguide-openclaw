import { fetchWithSsrFGuard, ssrfPolicyFromHttpBaseUrlAllowedOrigin } from 'openclaw/plugin-sdk/ssrf-runtime';
import { isLoopback } from './client.js';
const MAX_BODY_BYTES = 64 * 1024;
async function readText(response) {
    const decoder = new TextDecoder();
    let text = '', size = 0;
    for await (const chunk of response.body ?? []) {
        size += chunk.byteLength;
        if (size > MAX_BODY_BYTES)
            throw new Error(`The answer is larger than ${MAX_BODY_BYTES} bytes.`);
        text += decoder.decode(chunk, { stream: true });
    }
    return text + decoder.decode();
}
/**
 * One GET through OpenClaw's guarded fetch, which pins the address and blocks private networks. A redirect is an error, so
 * a question never travels to another host. This machine is reachable only when the configured service address is on it.
 */
export async function guardedGet(address, signal) {
    const url = new URL(address), policy = isLoopback(url) ? ssrfPolicyFromHttpBaseUrlAllowedOrigin(url.origin) : undefined;
    const { response, release } = await fetchWithSsrFGuard({ url: address, init: { headers: { accept: 'application/json' } }, signal, maxRedirects: 0,
        auditContext: 'agentshopguide', ...(policy ? { policy } : {}) });
    try {
        return { status: response.status, body: [200, 404].includes(response.status) ? await readText(response) : '' };
    }
    finally {
        await release();
    }
}
