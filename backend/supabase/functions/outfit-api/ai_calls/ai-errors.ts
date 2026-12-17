import { APICallError, NoObjectGeneratedError, NoOutputGeneratedError, RetryError } from 'ai';

// Fehler aus generateText → Antwort an die App
export function ai_error_response(error: unknown): Response | null {
    const cause = RetryError.isInstance(error) ? error.lastError : error; // Retry-Hülle auspacken
    if (APICallError.isInstance(cause) && cause.statusCode === 429) {
        return Response.json({ error: 'rate_limited' }, { status: 429 });
    }
    if (cause instanceof DOMException && (cause.name === 'TimeoutError' || cause.name === 'AbortError')) {
        return Response.json({ error: 'timeout' }, { status: 504 });
    }
    if (NoObjectGeneratedError.isInstance(cause) || NoOutputGeneratedError.isInstance(cause)) {
        return Response.json({ error: 'ai_failed' }, { status: 502 });
    }
    return null; // unbekannt → internal_error
}