/**
 * Whether two row values describe the same command. Apps often rebuild their
 * command objects on every render, so identity is not enough, and a handler
 * defined inline is a new function each time, so functions compare by source.
 */
export function isEqual(a: unknown, b: unknown, seen = new Set()): boolean {
  if (Object.is(a, b)) return true
  if (typeof a === 'function' && typeof b === 'function') {
    return String(a) === String(b)
  }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (a instanceof Date && b instanceof Date) return +a === +b
  if (!isPlain(a) || !isPlain(b) || Array.isArray(a) !== Array.isArray(b)) {
    return false
  }
  // Already being compared further up, so a cycle adds nothing.
  if (seen.has(a)) return true
  seen.add(a)
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      (key) => key in b && isEqual((a as any)[key], (b as any)[key], seen),
    )
  )
}

function isPlain(value: object) {
  const prototype = Object.getPrototypeOf(value)
  return Array.isArray(value) || prototype === Object.prototype || !prototype
}
