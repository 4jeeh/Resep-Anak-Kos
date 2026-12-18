export function amountInput(raw, unit) {
  const input = raw.trim()
  if (!input || input.length > 14) return null
  if (unit === 100) {
    if (!/^\d{1,7}(?:[.,]\d{1,2})?$/.test(input)) return null
    const [whole, fraction = ''] = input.split(/[.,]/)
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  }
  if (!/^(?:\d{1,10}|\d{1,3}([.,])\d{3}(?:\1\d{3})*)$/.test(input)) return null
  return Number(input.replace(/[.,]/g, ''))
}

export function secondsLeft(deadline, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}
