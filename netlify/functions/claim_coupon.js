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

function pickFirstHiddenCoupon(storeData){
  const coupons = Array.isArray(storeData.coupons) ? storeData.coupons : [];
  return coupons.find(c => (c.status || "hidden") === "hidden" && !c.assigned_to) || null;
}

export default async (req, context) => {
  if (req.method !== "POST") return json({ ok:false, error:"method_not_allowed" }, 405);

  let body;
  try { body = await req.json(); } catch { return json({ ok:false, error:"invalid_json" }, 400); }
  const ambassadorId = body?.ambassador_id;
  if (!ambassadorId) return json({ ok:false, error:"missing_ambassador_id" }, 400);

  const store = getStore({ name: STORE_NAME, consistency: "strong" });

  // Retry optimistic concurrency a few times
  for (let attempt = 0; attempt < 6; attempt++) {
    const current = await store.getWithMetadata(DATA_KEY, { type: "json" });
    const data = current?.data;
    const etag = current?.etag;

    if (!data) return json({ ok:false, error:"data_not_initialized" }, 409);

    // If already assigned
    const existing = (data.coupons || []).find(c => c.assigned_to === ambassadorId && (c.status === "visible" || c.status === "shown"));
    if (existing) {
      return json({ ok:true, coupon: existing, already: true });
    }

    const coupon = pickFirstHiddenCoupon(data);
    if (!coupon) {
      return json({ ok:false, error:"no_coupons_left" }, 404);
    }

    // Update coupon
    coupon.status = "visible";
    coupon.assigned_to = ambassadorId;

    try {
      await store.setJSON(DATA_KEY, data, etag ? { onlyIfMatch: etag } : undefined);
      return json({ ok:true, coupon, already: false });
    } catch (e) {
      // ETag mismatch → retry
      continue;
    }
  }

  return json({ ok:false, error:"conflict_retry_failed" }, 409);
};
