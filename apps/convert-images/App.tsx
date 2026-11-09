import { DropZone, previewDownload, Status, type Notice } from '@shared/_components'
import { asFileList, setExampleFiller } from '@shared/exampleFill'
import { sampleImage } from '@shared/sampleImage'
import { useEffect, useRef, useState } from 'preact/hooks'
import './convert.css'
import {
  convertImage,
  detectInput,
  inputLabels,
  outputName,
  outputs,
  suggestedOutput,
  type InputKind,
  type OutputId,
} from './formats'

export function App() {
  const [file, setFile] = useState<File | null>(null)
  const [kind, setKind] = useState<InputKind | null>(null)
  const [choice, setChoice] = useState<OutputId>('png')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [sourceUrl, setSourceUrl] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  busyRef.current = busy

  useEffect(() => {
    const paint = (context: CanvasRenderingContext2D) => {
      context.fillStyle = '#e7eef6'
      context.fillRect(0, 0, 320, 200)
      context.fillStyle = '#154273'
      context.fillRect(40, 40, 240, 120)
    }
    const load = (name: string, mime: 'image/png' | 'image/jpeg', output: OutputId) => {
      if (busyRef.current) return false
      void sampleImage(name, mime, 320, 200, paint).then((file) => {
        loadFile(asFileList(file))
        setChoice(output)
        setNotice({ kind: 'info', text: `${name} staat klaar als ${output === 'jpeg' ? 'JPEG' : output.toUpperCase()}.` })
      }).catch((cause: unknown) => {
        setNotice({
          kind: 'error',
          text: cause instanceof Error ? cause.message : 'Kon het voorbeeld niet laden.',
        })
      })
      return true
    }
    const stops = [
      setExampleFiller('png', () => load('foto.jpg', 'image/jpeg', 'png')),
      setExampleFiller('jpeg', () => load('scan.png', 'image/png', 'jpeg')),
      setExampleFiller('webp', () => load('foto.png', 'image/png', 'webp')),
    ]
    return () => {
      for (const stop of stops) stop()
    }
  }, [])
  const selected = outputs.find((output) => output.id === choice) ?? outputs[0]

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl)
    }
  }, [sourceUrl])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function loadFile(list: FileList | null) {
    const next = list?.[0]
    if (!next) return
    const detected = detectInput(next)
    if (!detected) {
      setFile(null)
      setKind(null)
      setSourceUrl(null)
      setPreviewUrl(null)
      setNotice({
        kind: 'error',
        text: `${next.name} is geen PNG, JPEG, WebP of GIF.`,
      })
      return
    }
    setFile(next)
    setKind(detected)
    setChoice(suggestedOutput(detected))
    setSourceUrl(URL.createObjectURL(next))
    setPreviewUrl(null)
    const extra = list && list.length > 1 ? ' Alleen het eerste bestand wordt gebruikt.' : ''
    setNotice(
      detected === 'gif'
        ? { kind: 'warning', text: `Alleen het eerste frame van ${next.name} blijft behouden.${extra}` }
        : extra
          ? { kind: 'info', text: extra.trim() }
          : null,
    )
  }

  async function download() {
    if (!file || !selected) return
    setBusy(true)
    setNotice(null)
    try {
      const blob = await convertImage(file, selected.mime)
      const name = outputName(file.name, selected.extension)
      setPreviewUrl(previewDownload(blob, name))
      setNotice({ kind: 'success', text: `${name} opgeslagen.` })
    } catch (cause) {
      setNotice({
        kind: 'error',
        text: cause instanceof Error ? cause.message : 'Kon de afbeelding niet omzetten.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div class="stack">
      <DropZone
        hint="Zet hier een afbeelding neer, of kies een bestand."
        label="Kies een bestand"
        accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
        onFiles={loadFile}
      />
      {file && kind ? (
        <section class="panel">
          <p>
            {file.name} · {inputLabels[kind]}
          </p>
          <p>Kies een uitvoer.</p>
          <p class="actions">
            {outputs.map((output) => (
              <button
                key={output.id}
                type="button"
                class={choice === output.id ? undefined : 'secondary'}
                onClick={() => {
                  setChoice(output.id)
                  setPreviewUrl(null)
                  setNotice(null)
                }}
              >
                {output.label}
              </button>
            ))}
          </p>
          <p>{selected.detail}</p>
          <p class="meta">Wordt opgeslagen als {outputName(file.name, selected.extension)}</p>
          <button type="button" disabled={busy} onClick={download}>
            {busy ? 'Omzetten…' : `Downloaden ${outputName(file.name, selected.extension)}`}
          </button>
          {previewUrl || sourceUrl ? (
            <p>
              <img
                class="preview"
                src={previewUrl ?? sourceUrl ?? ''}
                alt={previewUrl ? 'Omgezette afbeelding' : file.name}
                onError={() => setNotice({ kind: 'error', text: `Kon ${file.name} niet laden.` })}
              />
            </p>
          ) : null}
        </section>
      ) : null}
      <Status notice={notice} />
    </div>
  )
}
