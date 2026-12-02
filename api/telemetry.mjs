const events = new Map([
  ["browser_error", "Unhandled browser error"],
  ["unhandled_rejection", "Unhandled promise rejection"],
]);
const pages = new Set(["home", "admin", "admin-gallery", "favorites", "login"]);
let budget = { resets: 0, remaining: 0 };

function takeSlot() {
  const now = Date.now();
  if (now >= budget.resets) budget = { resets: now + 60_000, remaining: 30 };
  if (budget.remaining === 0) return false;
  budget.remaining--;
  return true;
}

export default async function telemetry(req, res) {
  function respond(status) {
    res.writeHead(status, { "Cache-Control": "no-store" }).end();
  }

  if (req.method !== "POST") return respond(405);
  // Host comparison constrains browser cross-origin writes; both services also cap request volume.
  const host = req.headers.host;
  const proto = process.env.VERCEL === "1" || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
  if (!host || req.headers.origin !== proto + "://" + host) return respond(403);
  if (req.headers["content-type"]?.split(";")[0]?.trim() !== "application/json") return respond(415);

  const { LOGNEST_URL, LOGNEST_API_KEY } = process.env;
  if (!LOGNEST_URL || !LOGNEST_API_KEY) return respond(204);

  let input;
  try {
    if (req.body !== undefined) {
      input = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    } else {
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 512) return respond(413);
        chunks.push(chunk);
      }
      input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    }
  } catch {
    return respond(400);
  }

  if (!input || !events.has(input.event) || !pages.has(input.page)) return respond(400);
  if (!takeSlot()) return respond(429);

  try {
    const response = await fetch(new URL("/api/v1/ingest", LOGNEST_URL), {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json", "x-api-key": LOGNEST_API_KEY },
      body: JSON.stringify({
        level: "ERROR",
        service: "kasra-web",
        message: events.get(input.event),
        metadata: { page: input.page, event: input.event },
        timestamp: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(2500),
    });
    return respond(response.ok ? 204 : response.status === 429 ? 429 : 502);
  } catch {
    return respond(502);
  }
}
