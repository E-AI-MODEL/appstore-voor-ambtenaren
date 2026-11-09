import { setExampleFiller } from '@shared/exampleFill'
import { useEffect, useState } from 'preact/hooks'
import { checkLines } from './check'
import './check.css'

const example = '123456782\nNL91 ABNA 0417 1643 00\n12345678\nNL123456782B01'

export function App() {
  const [text, setText] = useState('')

  useEffect(() => setExampleFiller('default', () => {
    setText(example)
    return true
  }), [])
  const results = checkLines(text)

  return (
    <div class="stack">
      <section class="panel">
        <label class="field">
          Nummers, één per regel
          <textarea
            rows={8}
            value={text}
            placeholder={'123456782\nNL91 ABNA 0417 1643 00\n12345678'}
            onInput={(event) => setText(event.currentTarget.value)}
          />
        </label>
      </section>
      {results.length > 0 ? (
        <section class="panel">
          <ul class="results">
            {results.map((row, index) => (
              <li key={`${row.input}-${index}`}>
                <p class={`status ${row.kind}`}>
                  {row.label}: {row.input}
                </p>
                <p class="meta">{row.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
