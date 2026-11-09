import { imagesFromOffice } from './office'
import { imagesFromPdf } from './pdf'
import type { PullResult } from './types'

export type Kind = 'pdf' | 'word' | 'powerpoint'

export function kindOf(file: File): Kind | 'old' | null {
  const name = file.name.toLowerCase()
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf'
  if (name.endsWith('.docx') || name.endsWith('.docm')) return 'word'
  if (name.endsWith('.pptx') || name.endsWith('.pptm')) return 'powerpoint'
  if (name.endsWith('.doc') || name.endsWith('.ppt')) return 'old'
  return null
}

export function pullImages(file: File, kind: Kind) {
  return file.arrayBuffer().then((bytes) => {
    if (kind === 'pdf') return imagesFromPdf(bytes)
    return imagesFromOffice(bytes, kind)
  })
}

export function resultNote(result: PullResult) {
  const parts = [
    result.duplicates === 1 ? '1 dubbele afbeelding overgeslagen.' : result.duplicates > 1 ? `${result.duplicates} dubbele afbeeldingen overgeslagen.` : '',
    result.skippedSmall > 0 ? 'Heel kleine plaatjes zijn overgeslagen.' : '',
    result.unreadable > 0 || result.partial ? 'Niet elke afbeelding kon worden gelezen.' : '',
  ]
  return parts.filter(Boolean).join(' ')
}

export type { PullResult }
