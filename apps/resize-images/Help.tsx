import { ExampleButton } from '@shared/_components'

export function ResizeHelp() {
  return (
    <>
      <section class="panel">
        <p>De afbeelding krijgt een nieuwe breedte en hoogte in pixels. De verhouding blijft staan, tenzij je dat uitzet.</p>
        <ol>
          <li>Zet een PNG, JPEG, WebP of GIF neer.</li>
          <li>Pas de breedte of de hoogte aan.</li>
          <li>Sla het resultaat op.</li>
        </ol>
      </section>
      <section class="panel">
        <p>
          <strong>Voorbeeld.</strong> <code>foto.jpg</code> van 1200 × 800 wordt bij breedte 600 opgeslagen als{' '}
          <code>foto-600x400.jpg</code>.
        </p>
        <ExampleButton />
      </section>
      <p class="warning">
        Een GIF wordt een stilstaand PNG van het eerste frame. Breedte en hoogte mogen hoogstens 8000 pixels zijn.
      </p>
    </>
  )
}
