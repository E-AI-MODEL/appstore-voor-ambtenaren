import type { ComponentChildren } from 'preact'
import { runExample } from '../exampleFill'

export function ExampleButton({
  id = 'default',
  children = 'Klik hier voor een voorbeeld',
}: {
  id?: string
  children?: ComponentChildren
}) {
  return (
    <p class="actions">
      <button
        type="button"
        onClick={(event) => {
          if (runExample(id) === false) return
          event.currentTarget.closest('dialog')?.close()
        }}
      >
        {children}
      </button>
    </p>
  )
}
