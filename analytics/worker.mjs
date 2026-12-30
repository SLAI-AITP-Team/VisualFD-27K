const origin = "https://slai-aitp-team.github.io";
const sources = new Set(["github", "huggingface", "arxiv", "search", "direct", "other"]);
const bots = /bot\b|crawler|spider|headless|preview|curl\/|wget\/|python-requests/i;

export default {
  async fetch(request, env) {
    const { headers } = request;
    if (
      request.method !== "POST" ||
      new URL(request.url).pathname !== "/visit" ||
      headers.get("Origin") !== origin
    ) {
      return new Response(null, { status: 404 });
    }
    const ok = () =>
      new Response(null, {
        status: 204,
        headers: { "Access-Control-Allow-Origin": origin, "Cache-Control": "no-store" },
      });
    const ip = headers.get("CF-Connecting-IP");
    const agent = headers.get("User-Agent");
    if (
      !ip ||
      !agent ||
      bots.test(agent) ||
      headers.get("DNT") === "1" ||
      headers.get("Sec-GPC") === "1"
    )
      return ok();

    // Store only a fixed category, never a referring URL or request body.
    const category = new URL(request.url).searchParams.get("source");
    const source = sources.has(category) ? category : "other";
    const country = request.cf?.country;
    const region = /^[A-Z]{2}$/.test(country) ? country : "XX";
    const encode = (text) => new TextEncoder().encode(text);
    if (!env.IP_KEY) return new Response(null, { status: 503 });
    const key = await crypto.subtle.importKey(
      "raw",
      encode(env.IP_KEY),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const visitor = await crypto.subtle.sign("HMAC", key, encode(ip));
    await env.DB.prepare(
      `
      INSERT INTO visits (day, visitor, source, region)
      VALUES (date('now', '+8 hours'), ?, ?, ?)
      ON CONFLICT(day, visitor) DO UPDATE SET views = views + 1
    `,
    )
      .bind(new Uint8Array(visitor), source, region)
      .run();
    return ok();
  },
};
