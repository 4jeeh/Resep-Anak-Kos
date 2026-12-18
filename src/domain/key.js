export function validKey(key) {
  return typeof key === 'string' && /^(?:AIza[a-zA-Z0-9_-]{31,45}|AQ\.[a-zA-Z0-9._-]{30,256})$/.test(key)
}
