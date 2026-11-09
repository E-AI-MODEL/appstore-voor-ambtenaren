import { cleanup } from './binary'
import type { Field } from './types'

const wanted: { names: string[]; label: string; group: Field['group'] }[] = [
  { names: ['dc:title'], label: 'Titel', group: 'Tekst' },
  { names: ['dc:description'], label: 'Beschrijving', group: 'Tekst' },
  { names: ['dc:creator'], label: 'Auteur', group: 'Tekst' },
  { names: ['dc:rights'], label: 'Auteursrecht', group: 'Tekst' },
  { names: ['dc:subject'], label: 'Trefwoorden', group: 'Tekst' },
  { names: ['photoshop:Headline'], label: 'Kop', group: 'Tekst' },
  { names: ['photoshop:Credit'], label: 'Credit', group: 'Tekst' },
  { names: ['photoshop:Instructions'], label: 'Instructie', group: 'Tekst' },
  { names: ['photoshop:City', 'Iptc4xmpCore:City'], label: 'Plaats', group: 'Locatie' },
  { names: ['photoshop:State', 'Iptc4xmpCore:ProvinceState'], label: 'Provincie', group: 'Locatie' },
  { names: ['photoshop:Country', 'Iptc4xmpCore:CountryName'], label: 'Land', group: 'Locatie' },
  { names: ['xmp:CreatorTool'], label: 'Software', group: 'Camera' },
  { names: ['xmp:CreateDate', 'photoshop:DateCreated'], label: 'Gemaakt', group: 'Opname' },
  { names: ['xmpRights:UsageTerms'], label: 'Gebruiksvoorwaarden', group: 'Tekst' },
]

export function readXmp(xml: string) {
  const fields: Field[] = []
  for (const item of wanted) {
    const values = [...new Set(item.names.flatMap((name) => valuesOf(xml, name)))]
    if (values.length === 0) continue
    fields.push({ group: item.group, label: item.label, value: values.join(', ') })
  }
  return fields
}

function valuesOf(xml: string, name: string) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const values: string[] = []
  for (const match of xml.matchAll(new RegExp(`<${escaped}\\b[^>]*>([\\s\\S]*?)</${escaped}>`, 'gi'))) {
    const inner = match[1] ?? ''
    const items = [...inner.matchAll(/<rdf:li\b[^>]*>([\s\S]*?)<\/rdf:li>/gi)]
    if (items.length > 0) values.push(...items.map((item) => plain(item[1] ?? '')))
    else values.push(plain(inner.replace(/<[^>]+>/g, ' ')))
  }
  for (const match of xml.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, 'gi'))) {
    values.push(plain(match[1] ?? ''))
  }
  return values.filter(Boolean)
}

function plain(value: string) {
  const text = value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&amp;/g, '&')
  return cleanup(text)
}
