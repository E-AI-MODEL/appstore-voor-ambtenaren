import { ExampleButton } from '@shared/_components'

export function EditHelp() {
  return (
    <>
      <section class="panel">
        <p>De afbeelding blijft op dit apparaat. Draaien, spiegelen, formaat en kleur worden in de browser uitgerekend.</p>
        <ol>
          <li>Zet een PNG, JPEG, WebP of GIF neer.</li>
          <li>Draai of spiegel de afbeelding, recht zo nodig een beetje, en kies de nieuwe afmeting.</li>
          <li>Schuif helderheid, contrast en verzadiging. Zwart-wit kan ook.</li>
          <li>Sla op als PNG, JPEG of WebP. Bij JPEG en WebP stel je de kwaliteit in.</li>
        </ol>
      </section>
      <section class="panel">
        <p>
          <strong>Voorbeeld.</strong> <code>foto.jpg</code> van 960 × 640 krijgt contrast 140% en breedte 480. Het bestand
          wordt <code>foto-bewerkt.jpg</code>.
        </p>
        <ExampleButton />
      </section>
      <p class="warning">
        Een GIF wordt een stilstaand beeld van het eerste frame. Rechtzetten snijdt de hoeken bij zodat de foto het kader
        vult. Breedte en hoogte mogen hoogstens 8000 pixels zijn.
      </p>
    </>
  )
}
