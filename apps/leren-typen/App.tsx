import { setExampleFiller } from '@shared/exampleFill'
import { useEffect, useRef, useState } from 'preact/hooks'
import { Board } from './Board'
import { cueFor, targetOf } from './keys'
import { lessons } from './lessons'
import './type.css'

const storageKey = 'leren-typen-les'

type Run = {
  lesson: number
  index: number
  errors: number
  startedAt: number | null
  done: boolean
}

function fresh(lesson: number): Run {
  return { lesson, index: 0, errors: 0, startedAt: null, done: false }
}

function storedLesson() {
  try {
    const value = Number(localStorage.getItem(storageKey))
    if (Number.isInteger(value) && value >= 0 && value < lessons.length) return value
  } catch {
    /* een opgeslagen les is optioneel */
  }
  return 0
}

function cue(done: boolean, miss: boolean, expected: string | null) {
  if (done || !expected) return 'Les af.'
  const hint = cueFor(expected)
  return miss ? `Probeer opnieuw. ${hint}` : hint
}

function wordsPerMinute(run: Run, now: number) {
  if (run.startedAt === null) return null
  const elapsed = now - run.startedAt
  if (elapsed < 1000) return null
  return Math.round(run.index / 5 / (elapsed / 60000))
}

export function App() {
  const [run, setRun] = useState<Run>(() => fresh(storedLesson()))
  const [now, setNow] = useState(() => Date.now())
  const [miss, setMiss] = useState(false)
  const [caps, setCaps] = useState(false)
  const runRef = useRef(run)
  const inputRef = useRef<HTMLInputElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)
  const goRef = useRef<(lesson: number) => void>(() => {})
  const missTimer = useRef<number | null>(null)
  const caught = useRef(false)
  runRef.current = run

  function commit(next: Run) {
    runRef.current = next
    setRun(next)
    try {
      localStorage.setItem(storageKey, String(next.lesson))
    } catch {
      /* doorgaan zonder geheugen */
    }
  }

  function go(lesson: number) {
    if (missTimer.current !== null) window.clearTimeout(missTimer.current)
    setMiss(false)
    setCaps(false)
    commit(fresh(lesson))
    setNow(Date.now())
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 0)
  }
  goRef.current = go

  useEffect(
    () =>
      setExampleFiller('default', () => {
        goRef.current(0)
        return true
      }),
    [],
  )

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (run.startedAt === null || run.done) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [run.startedAt, run.done])

  useEffect(() => {
    const line = lineRef.current
    const current = line?.querySelector('.now')
    if (!line || !(current instanceof HTMLElement)) return
    const top = current.offsetTop
    const bottom = top + current.offsetHeight
    if (top < line.scrollTop) line.scrollTop = top
    else if (bottom > line.scrollTop + line.clientHeight) line.scrollTop = bottom - line.clientHeight
  }, [run.index, run.lesson])

  function flash() {
    setMiss(true)
    if (missTimer.current !== null) window.clearTimeout(missTimer.current)
    missTimer.current = window.setTimeout(() => setMiss(false), 200)
  }

  function press(key: string) {
    const current = runRef.current
    const expected = lessons[current.lesson].text[current.index]
    if (!expected || current.done) return
    const startedAt = current.startedAt ?? Date.now()
    setNow(Date.now())
    if (key === expected) {
      const index = current.index + 1
      if (missTimer.current !== null) window.clearTimeout(missTimer.current)
      setMiss(false)
      commit({ ...current, index, startedAt, done: index >= lessons[current.lesson].text.length })
      return
    }
    commit({ ...current, errors: current.errors + 1, startedAt })
    flash()
  }

  function undo() {
    const current = runRef.current
    if (current.index === 0) return
    if (missTimer.current !== null) window.clearTimeout(missTimer.current)
    setMiss(false)
    commit({ ...current, index: current.index - 1, done: false })
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    setCaps(event.getModifierState('CapsLock'))
    if (event.key === 'Backspace') {
      event.preventDefault()
      undo()
      return
    }
    if (event.key.length !== 1) return
    event.preventDefault()
    if (event.repeat) return
    caught.current = true
    queueMicrotask(() => {
      caught.current = false
    })
    press(event.key)
  }

  function onInput(event: Event) {
    const input = event.currentTarget
    if (!(input instanceof HTMLInputElement)) return
    const value = input.value
    input.value = ''
    if (caught.current || value.length !== 1) return
    press(value)
  }

  const lesson = lessons[run.lesson]
  const expected = lesson.text[run.index] ?? null
  const target = expected ? targetOf(expected) : null
  const tempo = wordsPerMinute(run, now)
  const attempts = run.index + run.errors
  const accuracy = attempts === 0 ? null : Math.round((run.index / attempts) * 100)
  const progress = Math.round((run.index / lesson.text.length) * 100)
  const groups = [...new Set(lessons.map((item) => item.group))]

  return (
    <div class="stack">
      <section class="panel">
        <label class="field">
          Les
          <select
            value={String(run.lesson)}
            onChange={(event) => go(Number(event.currentTarget.value))}
          >
            {groups.map((group) => (
              <optgroup key={group} label={group}>
                {lessons.flatMap((item, index) =>
                  item.group === group ? (
                    <option key={item.title} value={index}>
                      {index + 1}. {item.title}
                    </option>
                  ) : [],
                )}
              </optgroup>
            ))}
          </select>
        </label>
        <p class="type-coach">{lesson.coach}</p>
        <div
          class="type-line"
          ref={lineRef}
          onMouseDown={(event) => {
            event.preventDefault()
            inputRef.current?.focus()
          }}
        >
          <input
            ref={inputRef}
            class="type-catch"
            aria-label="Typ de oefening"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellcheck={false}
            onKeyDown={onKeyDown}
            onInput={onInput}
            onPaste={(event) => event.preventDefault()}
          />
          {lesson.text.split('').map((char, index) => {
            const state = index < run.index ? 'done' : index === run.index ? 'now' : 'wait'
            const shown = char === ' ' ? (state === 'done' ? '' : '·') : char
            return (
              <span key={index} class={`type-ch ${state}${char === ' ' ? ' space' : ''}${state === 'now' && miss ? ' bad' : ''}`}>
                {shown}
              </span>
            )
          })}
        </div>
        <p class="type-cue">{cue(run.done, miss, expected)}</p>
        <Board target={run.done ? null : target} miss={miss} />
        <p class="meta">Elke kleur is een vinger. De donkere toets is de volgende. De stip zit op f en j.</p>
        <div class="type-progress" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
        <dl class="type-stats">
          <div>
            <dt>Woorden/min</dt>
            <dd>{tempo === null ? '–' : tempo}</dd>
          </div>
          <div>
            <dt>Nauwkeurig</dt>
            <dd>{accuracy === null ? '–' : `${accuracy}%`}</dd>
          </div>
          <div>
            <dt>Fouten</dt>
            <dd>{run.errors}</dd>
          </div>
          <div>
            <dt>Tekens</dt>
            <dd>
              {run.index} / {lesson.text.length}
            </dd>
          </div>
        </dl>
        {run.done ? (
          <p class="status success">
            Klaar. {tempo === null ? '' : `${tempo} woorden per minuut, `}{accuracy ?? 100}% nauwkeurig, {run.errors === 1 ? '1 fout' : `${run.errors} fouten`}.
          </p>
        ) : null}
        {caps ? <p class="status warning">Caps Lock staat aan. Zet die uit, anders worden kleine letters hoofdletters.</p> : null}
        <p class="actions">
          <button type="button" class="secondary" disabled={run.lesson === 0} onClick={() => go(run.lesson - 1)}>
            Vorige les
          </button>
          <button type="button" class="secondary" onClick={() => go(run.lesson)}>
            Opnieuw
          </button>
          <button type="button" disabled={run.lesson === lessons.length - 1} onClick={() => go(run.lesson + 1)}>
            Volgende les
          </button>
        </p>
      </section>
    </div>
  )
}
