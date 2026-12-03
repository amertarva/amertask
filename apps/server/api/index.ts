import { app } from "../src/app";

interface NodeLikeRequest {
  url?: string;
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  rawBody?: string | Buffer;
}

function isWebRequest(value: Request | NodeLikeRequest): value is Request {
  return (
    value instanceof Request ||
    typeof (value as unknown as { headers?: { get?: unknown } }).headers?.get ===
      "function"
  );
}

function toWebRequest(incomingRequest: Request | NodeLikeRequest): Request {
  if (isWebRequest(incomingRequest)) {
    return incomingRequest;
  }

  const hostHeader = incomingRequest.headers?.host;
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
  const urlStr = `https://${host || "localhost"}${incomingRequest.url || "/"}`;
  const headers = new Headers();

  for (const [key, value] of Object.entries(incomingRequest.headers ?? {})) {
    if (Array.isArray(value)) {
      value.forEach((v) => headers.append(key, v));
    } else if (value) {
      headers.set(key, value);
    }
  }

  let body: BodyInit | undefined;
  const method = incomingRequest.method || "GET";

  if (method !== "GET" && method !== "HEAD") {
    // Preserve exact raw bytes when provided (required for GitHub webhook HMAC validation).
    if (incomingRequest.rawBody !== undefined) {
      body =
        typeof incomingRequest.rawBody === "string"
          ? incomingRequest.rawBody
          : new Uint8Array(incomingRequest.rawBody);
    } else if (incomingRequest.body) {
      body =
        typeof incomingRequest.body === "string"
          ? incomingRequest.body
          : JSON.stringify(incomingRequest.body);
    }
  }

  return new Request(urlStr, { method, headers, body });
}

async function handleRequest(
  incomingRequest: Request | NodeLikeRequest,
): Promise<Response> {
  const request = toWebRequest(incomingRequest);

  try {
    return await app.handle(request);
  } catch (error: unknown) {
    console.error("[vercel] Unhandled runtime error:", error);

    return new Response(
      JSON.stringify({
        error: "FUNCTION_RUNTIME_ERROR",
        message: "Internal Backend Error",
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}

export const GET = handleRequest;
export const POST = handleRequest;
export const PATCH = handleRequest;
export const DELETE = handleRequest;
export const PUT = handleRequest;
export const OPTIONS = handleRequest;
