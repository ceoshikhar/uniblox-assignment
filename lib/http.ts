/**
 * Shared HTTP helpers for the API route handlers.
 *
 * A single error shape keeps every endpoint consistent: failures always return
 * `{ error: { code, message } }` with an appropriate status. `code` is a stable,
 * machine-readable string the client can branch on; `message` is human-readable.
 */
export function apiError(
    status: number,
    code: string,
    message: string,
): Response {
    return Response.json({ error: { code, message } }, { status });
}
