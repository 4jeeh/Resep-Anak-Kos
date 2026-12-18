const WINDOW = 60_000
const CAPACITY = 2000

// Fixed windows expire in insertion order. Never evict an active entry to admit another.
export function checkLimit(buckets, id, maximum, now = Date.now()) {
  for (const [key, bucket] of buckets) {
    if (bucket.expires > now) break
    buckets.delete(key)
  }
  const active = buckets.get(id)
  if (!active) {
    if (buckets.size >= CAPACITY) return 60
    buckets.set(id, { count: 1, expires: now + WINDOW })
    return 0
  }
  if (active.count >= maximum) return Math.ceil((active.expires - now) / 1000)
  active.count++
  return 0
}
