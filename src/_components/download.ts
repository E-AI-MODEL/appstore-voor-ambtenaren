export function downloadUrl(url: string, name: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  downloadUrl(url, name)
  URL.revokeObjectURL(url)
}

export function previewDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  downloadUrl(url, name)
  return url
}
