import { ExampleButton } from '@shared/_components'

export function TypeHelp() {
  return (
    <>
      <section class="panel">
        <p>Je oefent de tienvingerregel. Elke vinger heeft eigen toetsen. Je kijkt naar het scherm, niet naar je toetsenbord.</p>
        <ol>
          <li>Leg je wijsvingers op de bultjes van de f en de j.</li>
          <li>Laat de andere vingers op de toetsen ernaast rusten. Duimen op de spatiebalk.</li>
          <li>Kies een les en typ de tekst. Een foute toets telt mee, maar je gaat pas verder bij de juiste.</li>
          <li>Ga na elke toets terug naar de thuisrij.</li>
        </ol>
      </section>
      <section class="panel">
        <p>
          <strong>Voorbeeld.</strong> Les 1 oefent alleen f en j. Typ <code>fff jjj</code> zonder naar je handen te kijken.
        </p>
        <ExampleButton />
      </section>
      <p class="warning">
        De lessen gaan uit van een QWERTY-toetsenbord, zoals op de meeste Nederlandse laptops. De apostrof en het aanhalingsteken zijn op veel systemen dode toetsen. Die zitten daarom niet in de oefeningen.
      </p>
    </>
  )
}
