import { downloadBlob, DropZone, Status, type Notice } from '@shared/_components'
import { asFileList, setExampleFiller } from '@shared/exampleFill'
import { sampleImage } from '@shared/sampleImage'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import './edit.css'
import {
  aspect,
  detectImage,
  exportEdit,
  loadImage,
  neutral,
  outputName,
  outputOf,
  paintEdit,
  previewCopy,
  previewPixels,
  sizeError,
  suggestedOutput,
  turnQuarter,
  outputs,
  type Adjustments,
  type ImageKind,
  type OutputId,
} from './edit'

export function App() {
  const [file, setFile] = useState<File | null>(null)
  const [kind, setKind] = useState<ImageKind | null>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [preview, setPreview] = useState<HTMLCanvasElement | null>(null)
  const [edit, setEdit] = useState<Adjustments>(neutral(1, 1))
  const [output, setOutput] = useState<OutputId>('png')
  const [quality, setQuality] = useState(92)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  busyRef.current = busy
  const selected = outputOf(output)
  const problem = image ? sizeError(edit.width, edit.height) : null

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !preview || problem) return
    const pixels = previewPixels(edit.width, edit.height)
    paintEdit(canvas, preview, edit, pixels.width, pixels.height, output === 'jpeg')
  }, [preview, edit, output, problem])

  useEffect(
    () =>
      setExampleFiller('default', () => {
        if (busyRef.current) return false
        const paint = (context: CanvasRenderingContext2D) => {
          context.fillStyle = '#8ecae6'
          context.fillRect(0, 0, 960, 360)
          context.fillStyle = '#7cb342'
          context.fillRect(0, 360, 960, 280)
          context.fillStyle = '#154273'
          context.fillRect(80, 180, 220, 280)
          context.fillStyle = '#f4c430'
          context.beginPath()
          context.arc(760, 120, 70, 0, Math.PI * 2)
          context.fill()
          context.fillStyle = '#1c1917'
          context.font = 'bold 72px sans-serif'
          context.fillText('FOTO', 380, 430)
        }
        void sampleImage('foto.jpg', 'image/jpeg', 960, 640, paint)
          .then(async (sample) => {
            const loaded = await loadFile(asFileList(sample))
            if (!loaded) return
            setEdit({ ...neutral(960, 640), width: 480, height: 320, contrast: 140 })
            setNotice({
              kind: 'info',
              text: 'foto.jpg is 960 × 640. Contrast staat op 140% en de breedte op 480.',
            })
          })
          .catch((cause: unknown) => {
            setNotice({
              kind: 'error',
              text: cause instanceof Error ? cause.message : 'Kon het voorbeeld niet laden.',
            })
          })
        return true
      }),
    [],
  )

  async function loadFile(list: FileList | null) {
    const next = list?.[0]
    if (!next || busyRef.current) return false
    const detected = detectImage(next)
    if (!detected) {
      setFile(null)
      setKind(null)
      setImage(null)
      setPreview(null)
      setNotice({ kind: 'error', text: `${next.name} is geen PNG, JPEG, WebP of GIF.` })
      return false
    }
    setBusy(true)
    try {
      const loaded = await loadImage(next)
      setFile(next)
      setKind(detected)
      setImage(loaded)
      setPreview(previewCopy(loaded, loaded.naturalWidth, loaded.naturalHeight))
      setEdit(neutral(loaded.naturalWidth, loaded.naturalHeight))
      setOutput(suggestedOutput(detected))
      setQuality(92)
      const extra = list && list.length > 1 ? ' Alleen het eerste bestand wordt gebruikt.' : ''
      setNotice(
        detected === 'gif'
          ? { kind: 'warning', text: `Een GIF wordt een stilstaand beeld van het eerste frame.${extra}` }
          : extra
            ? { kind: 'info', text: extra.trim() }
            : null,
      )
      return true
    } catch (cause) {
      setFile(null)
      setKind(null)
      setImage(null)
      setPreview(null)
      setNotice({
        kind: 'error',
        text: cause instanceof Error ? cause.message : 'Kon de afbeelding niet lezen.',
      })
      return false
    } finally {
      setBusy(false)
    }
  }

  function changeWidth(value: number) {
    if (!image || !Number.isFinite(value)) return
    setEdit((current) => ({
      ...current,
      width: value,
      height: current.lock
        ? Math.max(1, Math.round(value / aspect(image.naturalWidth, image.naturalHeight, current.quarter)))
        : current.height,
    }))
  }

  function changeHeight(value: number) {
    if (!image || !Number.isFinite(value)) return
    setEdit((current) => ({
      ...current,
      height: value,
      width: current.lock
        ? Math.max(1, Math.round(value * aspect(image.naturalWidth, image.naturalHeight, current.quarter)))
        : current.width,
    }))
  }

  function turn(direction: 1 | -1) {
    setEdit((current) => ({
      ...current,
      quarter: turnQuarter(current.quarter, direction),
      width: current.height,
      height: current.width,
    }))
  }

  function restore() {
    if (!image || !kind) return
    setEdit(neutral(image.naturalWidth, image.naturalHeight))
    setOutput(suggestedOutput(kind))
    setQuality(92)
    setNotice(
      kind === 'gif' ? { kind: 'warning', text: 'Een GIF wordt een stilstaand beeld van het eerste frame.' } : null,
    )
  }

  async function save() {
    if (!file || !image || busyRef.current) return
    if (problem) {
      setNotice({ kind: 'error', text: problem })
      return
    }
    setBusy(true)
    setNotice(null)
    try {
      let blob = await exportEdit(image, edit, selected.mime, quality / 100)
      let extension = selected.extension
      if (selected.id === 'webp' && blob.type !== 'image/webp') {
        blob = await exportEdit(image, edit, 'image/png', 1)
        extension = 'png'
      }
      const name = outputName(file.name, extension)
      downloadBlob(blob, name)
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

  const shown = problem ? { kind: 'error' as const, text: problem } : notice

  return (
    <div class="stack">
      <DropZone
        hint="Zet hier een afbeelding neer, of kies een bestand."
        label="Kies een afbeelding"
        accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
        onFiles={(files) => void loadFile(files)}
      />
      {file && image && preview ? (
        <section class="panel">
          <p>{caption(file.name, image, edit)}</p>
          <div class="stage">
            <canvas ref={canvasRef} class="preview" aria-label="Voorbeeld van de bewerkte afbeelding" />
          </div>
          <p>
            <strong>Draaien en spiegelen</strong>
          </p>
          <p class="actions">
            <button type="button" class="secondary" disabled={busy} onClick={() => turn(-1)}>
              Linksom
            </button>
            <button type="button" class="secondary" disabled={busy} onClick={() => turn(1)}>
              Rechtsom
            </button>
            <button
              type="button"
              aria-pressed={edit.flipX}
              class={edit.flipX ? undefined : 'secondary'}
              disabled={busy}
              onClick={() => setEdit((current) => ({ ...current, flipX: !current.flipX }))}
            >
              Spiegel horizontaal
            </button>
            <button
              type="button"
              aria-pressed={edit.flipY}
              class={edit.flipY ? undefined : 'secondary'}
              disabled={busy}
              onClick={() => setEdit((current) => ({ ...current, flipY: !current.flipY }))}
            >
              Spiegel verticaal
            </button>
          </p>
          <Slider
            label="Rechtzetten"
            min={-45}
            max={45}
            value={edit.straighten}
            unit="°"
            onChange={(straighten) => setEdit((current) => ({ ...current, straighten }))}
          />
          {edit.straighten !== 0 ? <p class="meta">De hoeken vallen weg zodat de foto het kader vult.</p> : null}
          <p>
            <strong>Formaat</strong>
          </p>
          <div class="sizes">
            <label class="field">
              Breedte
              <input
                type="number"
                min={1}
                max={8000}
                step={1}
                value={edit.width}
                onInput={(event) => changeWidth(Number(event.currentTarget.value))}
              />
            </label>
            <label class="field">
              Hoogte
              <input
                type="number"
                min={1}
                max={8000}
                step={1}
                value={edit.height}
                onInput={(event) => changeHeight(Number(event.currentTarget.value))}
              />
            </label>
          </div>
          <label class="choice">
            <input
              type="checkbox"
              checked={edit.lock}
              onChange={(event) => {
                const lock = event.currentTarget.checked
                setEdit((current) => {
                  if (!lock) return { ...current, lock }
                  const height = Math.max(
                    1,
                    Math.round(current.width / aspect(image.naturalWidth, image.naturalHeight, current.quarter)),
                  )
                  return { ...current, lock, height }
                })
              }}
            />
            Verhouding behouden
          </label>
          <p>
            <strong>Kleur</strong>
          </p>
          <Slider
            label="Helderheid"
            min={0}
            max={200}
            value={edit.brightness}
            unit="%"
            onChange={(brightness) => setEdit((current) => ({ ...current, brightness }))}
          />
          <Slider
            label="Contrast"
            min={0}
            max={200}
            value={edit.contrast}
            unit="%"
            onChange={(contrast) => setEdit((current) => ({ ...current, contrast }))}
          />
          <Slider
            label="Verzadiging"
            min={0}
            max={200}
            value={edit.saturation}
            unit="%"
            onChange={(saturation) => setEdit((current) => ({ ...current, saturation }))}
          />
          <label class="choice">
            <input
              type="checkbox"
              checked={edit.grayscale}
              onChange={(event) => setEdit((current) => ({ ...current, grayscale: event.currentTarget.checked }))}
            />
            Zwart-wit
          </label>
          <p>
            <strong>Opslaan als</strong>
          </p>
          <p class="actions">
            {outputs.map((item) => (
              <button
                key={item.id}
                type="button"
                class={output === item.id ? undefined : 'secondary'}
                onClick={() => setOutput(item.id)}
              >
                {item.label}
              </button>
            ))}
          </p>
          <p class="meta">{selected.detail}</p>
          {output !== 'png' ? (
            <Slider label="Kwaliteit" min={50} max={100} value={quality} unit="%" onChange={setQuality} />
          ) : null}
          <p class="meta">Wordt opgeslagen als {outputName(file.name, selected.extension)}</p>
          <p class="actions">
            <button type="button" disabled={busy || !!problem} onClick={() => void save()}>
              {busy ? 'Bezig…' : 'Opslaan'}
            </button>
            <button type="button" class="secondary" disabled={busy} onClick={restore}>
              Herstel
            </button>
          </p>
        </section>
      ) : null}
      <Status notice={shown} />
    </div>
  )
}

function Slider({
  label,
  min,
  max,
  value,
  unit,
  onChange,
}: {
  label: string
  min: number
  max: number
  value: number
  unit: string
  onChange: (value: number) => void
}) {
  return (
    <label class="field">
      <span class="slider-label">
        <span>{label}</span>
        <span>
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onInput={(event) => onChange(Number(event.currentTarget.value))}
      />
    </label>
  )
}

function caption(name: string, image: HTMLImageElement, edit: Adjustments) {
  const notes = []
  if (edit.quarter) notes.push(`stand ${edit.quarter * 90}°`)
  if (edit.flipX) notes.push('horizontaal gespiegeld')
  if (edit.flipY) notes.push('verticaal gespiegeld')
  const extra = notes.length ? ` (${notes.join(', ')})` : ''
  return `${name} is ${image.naturalWidth} × ${image.naturalHeight} pixels. Uitvoer is ${edit.width} × ${edit.height} pixels${extra}.`
}
