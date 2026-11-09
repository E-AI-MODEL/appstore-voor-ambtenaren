import { ExampleButton } from '@shared/_components'

export function QrHelp() {
  return (
    <>
      <section class="panel">
        <p>De code wordt op dit apparaat gemaakt. Er wordt niets verstuurd.</p>
        <ol>
          <li>Vul een tekst of een adres in.</li>
          <li>Kies QR-code maken.</li>
          <li>Bewaar de PNG.</li>
        </ol>
      </section>
      <section class="panel">
        <p>
          <strong>Voorbeeld.</strong> <code>https://example.com/</code> wordt <code>qr-code.png</code>.
        </p>
        <ExampleButton />
      </section>
      <p class="warning">Een heel lange tekst past niet in één code.</p>
    </>
  )
}
