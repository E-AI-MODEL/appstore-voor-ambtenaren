import { ExampleButton } from '@shared/_components'

export function ZwartHelp() {
  return (
    <>
      <section class="panel">
        <p>Namen, e-mailadressen, telefoonnummers, BSN’s en rekeningnummers worden op dit apparaat vervangen door zwarte balken. Er wordt niets verstuurd.</p>
        <ol>
          <li>Plak de tekst en kies Zwart lakken.</li>
          <li>Selecteer in het eerste vak een stuk dat je zelf wilt lakken, en kies Lak selectie.</li>
          <li>Kopieer het resultaat of sla het op. De oorspronkelijke tekst zit daar niet meer in.</li>
        </ol>
      </section>
      <section class="panel">
        <p>
          <strong>Voorbeeld.</strong> Plak <code>Mail jan.jansen@example.com, BSN 123456782.</code> Een balk dekt het adres en het nummer.
        </p>
        <ExampleButton />
        <p>De eerste keer duurt het laden van het model even. Plaats, provincie en postcode blijven staan. De herkenning is een hulpmiddel: lees de tekst zelf nog na.</p>
      </section>
      <p class="warning">
        Gebaseerd op Rampart van National Design Studio, licentie CC BY 4.0. Het model draait als ONNX in deze pagina.
      </p>
    </>
  )
}
