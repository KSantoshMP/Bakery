/* Sliding-window rate limiter (in-process, per serverless instance).

   Small, dependency-free protection against credential stuffing and
   spam bursts. Combined with the login delay + session expiry this is
   sufficient defence for a boutique site; a shared Redis counter can be
   added later without changing the call sites. */

const buckets = new Map();

export function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || now - bucket.start > windowMs) {
    bucket = { start: now, hits: 0 };
    buckets.set(key, bucket);
  }
  bucket.hits += 1;

  // Occasional sweep so the map can never grow unbounded.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (now - v.start > windowMs) buckets.delete(k);
    }
  }

  return {
    ok: bucket.hits <= limit,
    remaining: Math.max(0, limit - bucket.hits),
    retryAfterMs: Math.max(0, windowMs - (now - bucket.start)),
  };
}
