import { DropZone, previewDownload, Status, type Notice } from '@shared/_components'
import { asFileList, setExampleFiller } from '@shared/exampleFill'
import { sampleImage } from '@shared/sampleImage'
import { useEffect, useRef, useState } from 'preact/hooks'
import './resize.css'
import { detectImage, loadImage, outputFor, outputName, resizeImage, type ImageKind } from './resize'

export function App() {
  const [file, setFile] = useState<File | null>(null)
  const [kind, setKind] = useState<ImageKind | null>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [width, setWidth] = useState(0)
  const [height, setHeight] = useState(0)
  const [ratio, setRatio] = useState(1)
  const [lock, setLock] = useState(true)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  busyRef.current = busy

  useEffect(
    () =>
      setExampleFiller('default', () => {
        if (busyRef.current) return false
        void sampleImage('foto.jpg', 'image/jpeg', 1200, 800, (context) => {
          context.fillStyle = '#e7eef6'
          context.fillRect(0, 0, 1200, 800)
          context.fillStyle = '#154273'
          context.fillRect(80, 120, 1040, 560)
        }).then(async (file) => {
          await loadFile(asFileList(file))
          setWidth(600)
          setHeight(400)
          setRatio(1200 / 800)
          setNotice({ kind: 'info', text: 'foto.jpg is 1200 × 800. De breedte staat op 600.' })
        })
        return true
      }),
    [],
  )

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  async function loadFile(list: FileList | null) {
    const next = list?.[0]
    if (!next) return
    const detected = detectImage(next)
    if (!detected) {
      setFile(null)
      setKind(null)
      setImage(null)
      setPreviewUrl(null)
      setNotice({ kind: 'error', text: `${next.name} is geen PNG, JPEG, WebP of GIF.` })
      return
    }
    setBusy(true)
    try {
      const loaded = await loadImage(next)
      setFile(next)
      setKind(detected)
      setImage(loaded)
      setWidth(loaded.naturalWidth)
      setHeight(loaded.naturalHeight)
      setRatio(loaded.naturalWidth / loaded.naturalHeight || 1)
      setPreviewUrl(null)
      const extra = list && list.length > 1 ? ' Alleen het eerste bestand wordt gebruikt.' : ''
      setNotice(
        detected === 'gif'
          ? { kind: 'warning', text: `Een GIF wordt een stilstaand PNG van het eerste frame.${extra}` }
          : extra
            ? { kind: 'info', text: extra.trim() }
            : null,
      )
    } catch (cause) {
      setNotice({
        kind: 'error',
        text: cause instanceof Error ? cause.message : 'Kon de afbeelding niet lezen.',
      })
    } finally {
      setBusy(false)
    }
  }

  function changeWidth(value: number) {
    setWidth(value)
    if (lock) setHeight(Math.max(1, Math.round(value / ratio)))
  }

  function changeHeight(value: number) {
    setHeight(value)
    if (lock) setWidth(Math.max(1, Math.round(value * ratio)))
  }

  async function save() {
    if (!file || !kind || !image) return
    setBusy(true)
    setNotice(null)
    try {
      const output = outputFor(kind)
      let blob = await resizeImage(image, width, height, output.mime)
      let extension = output.extension
      if (kind === 'webp' && blob.type !== 'image/webp') {
        blob = await resizeImage(image, width, height, 'image/png')
        extension = 'png'
      }
      const name = outputName(file.name, extension, width, height)
      setPreviewUrl(previewDownload(blob, name))
      setNotice({ kind: 'success', text: `${name} opgeslagen.` })
    } catch (cause) {
      setNotice({
        kind: 'error',
        text: cause instanceof Error ? cause.message : 'Kon de afbeelding niet opslaan.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div class="stack">
      <DropZone
        hint="Zet hier een afbeelding neer, of kies een bestand."
        label="Kies een afbeelding"
        accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
        onFiles={(files) => void loadFile(files)}
      />
      {file && image ? (
        <section class="panel">
          <p>
            {file.name} is {image.naturalWidth} × {image.naturalHeight} pixels.
          </p>
          <div class="sizes">
            <label class="field">
              Breedte
              <input
                type="number"
                min={1}
                max={8000}
                value={width}
                onInput={(event) => changeWidth(Number(event.currentTarget.value))}
              />
            </label>
            <label class="field">
              Hoogte
              <input
                type="number"
                min={1}
                max={8000}
                value={height}
                onInput={(event) => changeHeight(Number(event.currentTarget.value))}
              />
            </label>
          </div>
          <label class="choice">
            <input type="checkbox" checked={lock} onChange={(event) => setLock(event.currentTarget.checked)} />
            Verhouding behouden
          </label>
          <p class="actions">
            <button type="button" disabled={busy} onClick={() => void save()}>
              {busy ? 'Bezig…' : 'Opslaan'}
            </button>
          </p>
          {previewUrl ? <img class="preview" src={previewUrl} alt="Verkleinde afbeelding" /> : null}
        </section>
      ) : null}
      <Status notice={notice} />
    </div>
  )
}
