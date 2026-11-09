export type Field = {
  group: 'Camera' | 'Opname' | 'Locatie' | 'Tekst' | 'Bestand'
  label: string
  value: string
}

export type Picture = {
  format: string
  mime: string
  width: number | null
  height: number | null
  fields: Field[]
  stripped: Uint8Array
}
