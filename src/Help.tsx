import { useRef } from 'preact/hooks'
import type { ComponentChildren } from 'preact'

export function Help({ children }: { children: ComponentChildren }) {
  const dialog = useRef<HTMLDialogElement>(null)

  function open() {
    const node = dialog.current
    if (!node || node.open) return
    node.showModal()
  }

  function close() {
    dialog.current?.close()
  }

  return (
    <>
      <button type="button" class="secondary help-open" onClick={open}>
        Help & voorbeelden
      </button>
      <dialog
        class="help"
        ref={dialog}
        aria-label="Help & voorbeelden"
        onClick={(event) => {
          if (event.target === dialog.current) close()
        }}
      >
        <div class="help-body">
          <div class="help-top">
            <h2>Help & voorbeelden</h2>
            <button type="button" class="secondary" onClick={close}>
              Sluiten
            </button>
          </div>
          <div class="help-list">{children}</div>
        </div>
      </dialog>
    </>
  )
}
