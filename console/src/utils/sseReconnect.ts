/**
 * Wraps a fetch factory with SSE reconnect + exponential back-off.
 *
 * If the underlying SSE stream closes with a transport error (network drop,
 * server restart) the wrapper re-invokes the factory and continues the outer
 * stream seamlessly, up to `maxRetries` attempts.
 *
 * @param factory   - Async function that returns a Response containing an SSE stream.
 * @param options   - Reconnect tuning parameters.
 */

export interface SseReconnectOptions {
  /** Maximum number of reconnect attempts (default: 5). */
  maxRetries?: number;
  /** Base delay in ms before first retry (default: 500). */
  baseDelayMs?: number;
  /** Maximum delay cap in ms (default: 16_000). */
  maxDelayMs?: number;
  /** Jitter factor 0–1 added to each delay (default: 0.25). */
  jitter?: number;
}

type FetchFactory = () => Promise<Response>;

/**
 * Returns a new Response whose body is a readable byte stream that transparently
 * reconnects the SSE source on transport failures.
 */
export function withSseReconnect(
  factory: FetchFactory,
  options: SseReconnectOptions = {},
): Promise<Response> {
  const {
    maxRetries = 5,
    baseDelayMs = 500,
    maxDelayMs = 16_000,
    jitter = 0.25,
  } = options;

  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();

  async function pump(attempt: number): Promise<void> {
    let response: Response;
    try {
      response = await factory();
    } catch (err) {
      if (attempt >= maxRetries) {
        writer.abort(err as Error);
        return;
      }
      await sleep(backoff(attempt, baseDelayMs, maxDelayMs, jitter));
      return pump(attempt + 1);
    }

    // Non-2xx → surface as error text and stop
    if (!response.ok) {
      const text = await response.text().catch(() => `HTTP ${response.status}`);
      // Write the error as an SSE data event so the UI can show it
      const errLine = `data: ${JSON.stringify({ error: text })}\n\n`;
      writer.write(new TextEncoder().encode(errLine)).catch(() => {});
      writer.close();
      return;
    }

    const body = response.body;
    if (!body) {
      writer.close();
      return;
    }

    const reader = body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        await writer.write(value);
      }
      // Stream ended cleanly — no reconnect needed
      writer.close();
    } catch (err) {
      // Transport error — try to reconnect
      if (attempt >= maxRetries) {
        writer.abort(err as Error);
        return;
      }
      const delay = backoff(attempt, baseDelayMs, maxDelayMs, jitter);
      console.warn(
        `[SSE] Stream interrupted (attempt ${attempt + 1}/${maxRetries + 1}), reconnecting in ${delay}ms`,
      );
      await sleep(delay);
      return pump(attempt + 1);
    }
  }

  pump(0).catch((err) => writer.abort(err));

  return Promise.resolve(
    new Response(readable, {
      headers: { "Content-Type": "text/event-stream" },
    }),
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function backoff(attempt: number, base: number, cap: number, jitterFactor: number): number {
  const expo = Math.min(cap, base * Math.pow(2, attempt));
  const jitterAmount = expo * jitterFactor * Math.random();
  return Math.floor(expo + jitterAmount);
}
