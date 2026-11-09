export function sampleImage(
  name: string,
  mime: 'image/png' | 'image/jpeg',
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return Promise.reject(new Error('Kon het voorbeeld niet maken.'))
  draw(context)
  return new Promise<File>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Kon het voorbeeld niet maken.'))
        else resolve(new File([blob], name, { type: mime }))
      },
      mime,
      0.85,
    )
  })
}
