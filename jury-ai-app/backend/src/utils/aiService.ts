export const chatbotRequest = async (path: string, authorization: string, question?: string) => {
  const baseUrl = process.env.FASTAPI_URL || 'http://localhost:8000';
  const form = question === undefined ? undefined : new URLSearchParams({ question });
  const response = await fetch(new URL(path, baseUrl), {
    method: form ? 'POST' : 'GET',
    headers: { Authorization: authorization },
    body: form,
    signal: AbortSignal.timeout(120_000),
    redirect: 'error'
  });
  return { status: response.status, body: await response.json() as Record<string, unknown> };
};
