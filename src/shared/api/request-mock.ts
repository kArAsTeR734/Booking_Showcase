const mockBaseUrl = '/api/mock';

export class MockApiError extends Error {
    constructor(
        readonly status: number,
        readonly details?: Record<string, unknown>,
    ) {
        super(`Mock API returned HTTP ${status}`);
    }

    get code(): string | undefined {
        return typeof this.details?.code === 'string' ? this.details.code : undefined;
    }
}

export async function requestMock(path: `/${string}`, init?: RequestInit, origin = '') {
    const response = await fetch(`${origin}${mockBaseUrl}${path}`, init);
    if (!response.ok) {
        const body: unknown = await response.json().catch(() => undefined);
        const details =
            typeof body === 'object' && body !== null && !Array.isArray(body)
                ? Object.fromEntries(Object.entries(body))
                : undefined;
        throw new MockApiError(response.status, details);
    }
    return response;
}
