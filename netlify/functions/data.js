import { getStore } from "@netlify/blobs";

const STORE_NAME = "utq";
const DATA_KEY = "utq_data_v1";

function json(resObj, status=200){
  return new Response(JSON.stringify(resObj), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

export default async (req, context) => {
  const store = getStore({ name: STORE_NAME, consistency: "strong" });

  if (req.method === "GET") {
    const data = await store.get(DATA_KEY, { type: "json" });
    if (!data) {
      return json({ ok: true, empty: true, data: null });
    }
    return json({ ok: true, empty: false, data });
  }

  if (req.method === "POST") {
    const adminKey = req.headers.get("x-admin-key") || "";
    const expected = process.env.UTQ_ADMIN_KEY || "";
    if (!expected || adminKey !== expected) {
      return json({ ok: false, error: "unauthorized" }, 401);
    }

    let body;
    try {
      body = await req.json();
    } catch (e) {
      return json({ ok: false, error: "invalid_json" }, 400);
    }

    // Basic validation (non-blocking)
    if (!body || typeof body !== "object") {
      return json({ ok: false, error: "invalid_payload" }, 400);
    }

    await store.setJSON(DATA_KEY, body);
    return json({ ok: true });
  }

  return json({ ok: false, error: "method_not_allowed" }, 405);
};
