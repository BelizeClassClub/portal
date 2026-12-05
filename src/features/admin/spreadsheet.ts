import type { UserRole } from '@/shared/lib/types'
import { parseUnitList } from '@/shared/lib/units'
import type { MemberPayload } from './api'

export interface ParsedRow extends MemberPayload {
  lines: number[]
  errors: string[]
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const TEMPLATE_CSV =
  'nome;email;unidades;cargo\n' +
  'Nome Sobrenome;pessoa@exemplo.com;101;condomino\n' +
  'Outra Pessoa;outra@exemplo.com;1502, 1503;conselho\n'

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '')
}

function detectDelimiter(firstLine: string): string {
  if (firstLine.includes('\t')) return '\t'
  const semicolons = firstLine.split(';').length
  const commas = firstLine.split(',').length
  return semicolons >= commas ? ';' : ','
}

// Minimal RFC 4180 parser: handles quoted cells with delimiters, quotes and line breaks.
function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (char === '"') {
        quoted = false
      } else {
        cell += char
      }
    } else if (char === '"' && cell === '') {
      quoted = true
    } else if (char === delimiter) {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }
  row.push(cell)
  rows.push(row)
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

function parseRole(raw: string): UserRole | undefined | null {
  const value = stripAccents(raw.trim().toLowerCase())
  if (!value) return undefined
  if (['condomino', 'morador', 'moradora', 'proprietario', 'inquilino'].includes(value)) return 'condomino'
  if (['conselho', 'conselheiro', 'conselheira', 'subsindico', 'subsindica'].includes(value)) return 'conselho'
  if (['admin', 'administrador', 'administradora', 'administracao', 'sindico', 'sindica'].includes(value)) return 'admin'
  return null
}

function columnIndexes(header: string[]): { name: number; email: number; units: number; role: number } | null {
  const normalized = header.map((h) => stripAccents(h.trim().toLowerCase()))
  const email = normalized.findIndex((h) => h === 'email' || h === 'e-mail')
  if (email === -1) return null
  const find = (...names: string[]) => normalized.findIndex((h) => names.includes(h))
  return {
    name: find('nome', 'nome completo'),
    email,
    units: find('unidade', 'unidades', 'apartamento', 'apto'),
    role: find('cargo', 'perfil', 'funcao', 'papel'),
  }
}

export function parseSpreadsheet(text: string): ParsedRow[] {
  const clean = text.replace(/^﻿/, '')
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? ''
  const table = parseDelimited(clean, detectDelimiter(firstLine))
  if (table.length === 0) return []

  const fromHeader = columnIndexes(table[0])
  const cols = fromHeader ?? { name: 0, email: 1, units: 2, role: 3 }
  const startLine = fromHeader ? 1 : 0
  const byEmail = new Map<string, ParsedRow>()
  const rows: ParsedRow[] = []

  table.slice(startLine).forEach((cells, index) => {
    const line = index + startLine + 1
    const get = (i: number) => (i >= 0 ? (cells[i] ?? '').trim() : '')
    const email = get(cols.email).toLowerCase()
    const { units, invalid } = parseUnitList(get(cols.units))
    const unitErrors = invalid.map((u) => `Unidade inválida: "${u}"`)
    const role = parseRole(get(cols.role))

    const existing = email ? byEmail.get(email) : undefined
    if (existing) {
      // Same person listed again (e.g. one line per unit): merge units instead of failing.
      existing.lines.push(line)
      existing.units = [...new Set([...existing.units, ...units])].sort((a, b) => Number(a) - Number(b))
      existing.errors.push(...unitErrors)
      if (!existing.role && role) existing.role = role
      return
    }

    const row: ParsedRow = {
      lines: [line],
      full_name: get(cols.name),
      email,
      units,
      role: role ?? undefined,
      errors: unitErrors,
    }
    if (role === null) row.errors.push(`Cargo desconhecido: "${get(cols.role)}"`)
    rows.push(row)
    if (email) byEmail.set(email, row)
  })

  for (const row of rows) {
    if (!row.full_name) row.errors.push('Nome em branco')
    if (!EMAIL_RE.test(row.email)) row.errors.push('E-mail inválido')
    const hasUnitError = row.errors.some((e) => e.startsWith('Unidade inválida'))
    if (row.units.length === 0 && row.role !== 'admin' && !hasUnitError) row.errors.push('Sem unidade')
  }
  return rows
}

export function downloadTemplate(): void {
  // BOM so Excel opens accents correctly.
  const blob = new Blob(['﻿' + TEMPLATE_CSV], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'modelo-moradores.csv'
  link.click()
  URL.revokeObjectURL(url)
}
