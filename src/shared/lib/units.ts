// Single tower: floors 1-30, units 01-03 (101..3003). Mirrored in the units_label_check
// constraint and in the admin-members Edge Function.
export const UNIT_RE = /^([1-9]|[12][0-9]|30)0[1-3]$/

const SEPARATORS = /[,;|/]+/

// Keeps only digits so "Apto 101" or "A-101" become "101"; null when it isn't a real unit.
export function normalizeUnit(raw: string): string | null {
  const digits = raw.replace(/\D/g, '').replace(/^0+/, '')
  return UNIT_RE.test(digits) ? digits : null
}

export function parseUnitList(value: string): { units: string[]; invalid: string[] } {
  const units = new Set<string>()
  const invalid: string[] = []
  for (const token of value.split(SEPARATORS).map((t) => t.trim()).filter(Boolean)) {
    const unit = normalizeUnit(token)
    if (unit) units.add(unit)
    else invalid.push(token)
  }
  return { units: [...units].sort((a, b) => Number(a) - Number(b)), invalid }
}
