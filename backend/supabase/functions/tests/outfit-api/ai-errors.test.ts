import { assertEquals } from 'jsr:@std/assert@^1';
import { APICallError, NoObjectGeneratedError, NoOutputGeneratedError, RetryError } from 'ai';

import { ai_error_response } from '../../outfit-api/ai_calls/ai-errors.ts';

function api_error(statusCode: number) {
    return new APICallError({ message: `HTTP ${statusCode}`, url: 'https://example.invalid', requestBodyValues: {}, statusCode });
}

function retry_error(...errors: unknown[]) {
    return new RetryError({ message: 'retries failed', reason: 'maxRetriesExceeded', errors });
}

function no_object_error() {
    return new NoObjectGeneratedError({
        message: 'no object',
        response: { id: 'x', timestamp: new Date(), modelId: 'test' },
        usage: {} as never,
        finishReason: 'stop',
    });
}

// Status + Body der Antwort, null wenn kein KI-Fehler erkannt wurde.
async function mapped(error: unknown) {
    const response = ai_error_response(error);
    return response && { status: response.status, body: await response.json() };
}

Deno.test('ai_error_response: Gemini 429 → 429 rate_limited', async () => {
    assertEquals(await mapped(api_error(429)), { status: 429, body: { error: 'rate_limited' } });
});

Deno.test('ai_error_response: 429 als letzter Fehler im RetryError → 429', async () => {
    assertEquals(await mapped(retry_error(api_error(500), api_error(429))), { status: 429, body: { error: 'rate_limited' } });
});

Deno.test('ai_error_response: nur der letzte Fehler im RetryError zählt', async () => {
    assertEquals(await mapped(retry_error(api_error(429), api_error(500))), null);
});

Deno.test('ai_error_response: andere API-Fehler sind kein KI-Sonderfall', async () => {
    assertEquals(await mapped(api_error(500)), null);
    assertEquals(await mapped(api_error(400)), null);
});

Deno.test('ai_error_response: Timeout → 504 timeout', async () => {
    assertEquals(await mapped(new DOMException('timed out', 'TimeoutError')), { status: 504, body: { error: 'timeout' } });
    assertEquals(await mapped(new DOMException('aborted', 'AbortError')), { status: 504, body: { error: 'timeout' } });
});

Deno.test('ai_error_response: andere DOMException ist kein Timeout', async () => {
    assertEquals(await mapped(new DOMException('x', 'SyntaxError')), null);
});

Deno.test('ai_error_response: ungültige Antwort → 502 ai_failed', async () => {
    assertEquals(await mapped(no_object_error()), { status: 502, body: { error: 'ai_failed' } });
    assertEquals(await mapped(new NoOutputGeneratedError()), { status: 502, body: { error: 'ai_failed' } });
});

Deno.test('ai_error_response: ungültige Antwort im RetryError → 502', async () => {
    assertEquals(await mapped(retry_error(no_object_error())), { status: 502, body: { error: 'ai_failed' } });
});

Deno.test('ai_error_response: unbekannte Fehler → null (wird internal_error)', async () => {
    assertEquals(await mapped(new Error('boom')), null);
    assertEquals(await mapped('string error'), null);
    assertEquals(await mapped(undefined), null);
});
