export type PulledImage = {
  name: string
  type: string
  bytes: Uint8Array
}

export type PullResult = {
  images: PulledImage[]
  duplicates: number
  skippedSmall: number
  unreadable: number
  partial: boolean
}

export function emptyResult(): PullResult {
  return { images: [], duplicates: 0, skippedSmall: 0, unreadable: 0, partial: false }
}
