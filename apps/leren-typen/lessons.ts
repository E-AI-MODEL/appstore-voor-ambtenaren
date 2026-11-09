import { knownChar } from './keys'

export type Lesson = {
  group: string
  title: string
  coach: string
  text: string
}

export const lessons: Lesson[] = [
  {
    group: 'Thuisrij',
    title: 'f en j',
    coach: 'Leg je wijsvingers op de bultjes van de f en de j. Laat de andere vingers op de toetsen ernaast rusten.',
    text: 'fff jjj fff jjj fjf jfj ff jj fj jf fjj jff fjf jfj fff jjj fj jf fjf jfj ff jj fj jf',
  },
  {
    group: 'Thuisrij',
    title: 'd en k',
    coach: 'De middelvingers doen de d en de k. Keer daarna terug naar f en j.',
    text: 'ddd kkk ddd kkk dkd kdk dk kd ddd kkk fdf jkj dkd kdk fd jk dj kf dd kk dk kd dk',
  },
  {
    group: 'Thuisrij',
    title: 's en l',
    coach: 'De ringvingers doen de s en de l. Til ze op en zet ze meteen weer thuis.',
    text: 'sss lll sss lll sls lsl sl ls sss lll fsf jlj dsd ksk sls lsl fs jl sd kl ss ll sl',
  },
  {
    group: 'Thuisrij',
    title: 'a en puntkomma',
    coach: 'De pinken doen de a en de puntkomma. De puntkomma staat direct rechts van de l.',
    text: 'aaa ;;; aaa ;;; a;a ;a; a; ;a asa ;l; afa ;j; ada ;k; a;a ;a; aa ;; a; ;a aa ;;',
  },
  {
    group: 'Thuisrij',
    title: 'De thuisrij',
    coach: 'Typ de hele thuisrij. Je vingers rusten op a s d f en j k l ;.',
    text: 'asdf jkl; fdsa ;lkj asdf jkl; fj dk sl a; als dak jas las sla klas kaas daad daal jak sal',
  },
  {
    group: 'Thuisrij',
    title: 'g en h',
    coach: 'De wijsvingers reiken naar binnen, naar de g en de h, en gaan daarna terug naar f en j.',
    text: 'ggg hhh ghg hgh gh hg fgf jhj ggg hhh dag hak gas had glas hals slag haak haas haag gal lag',
  },
  {
    group: 'Bovenste rij',
    title: 'e en i',
    coach: 'De middelvingers reiken omhoog, naar de e en de i.',
    text: 'eee iii eie iei de ke se le je ie die les kei eik eis idee lei kiel egel geel heel deel deksel',
  },
  {
    group: 'Bovenste rij',
    title: 'r en u',
    coach: 'De wijsvingers reiken omhoog, naar de r en de u.',
    text: 'rrr uuu rur uru ru ur uur deur reus duur ruk leer heer keer ruik regel hagel uur deur',
  },
  {
    group: 'Bovenste rij',
    title: 'w en o',
    coach: 'De ringvingers reiken omhoog, naar de w en de o.',
    text: 'www ooo wow owo wo ow woord hoe rood ook wol hoor doos oog log hol sok rok koel hoog',
  },
  {
    group: 'Bovenste rij',
    title: 'q en p',
    coach: 'De pinken reiken omhoog, naar de q en de p. De q gebruik je weinig, de p vaak.',
    text: 'qqq ppp qpq pqp qp pq qua pap kop pop pad pak pol peil speld plak help pap kop',
  },
  {
    group: 'Bovenste rij',
    title: 't en y',
    coach: 'De wijsvingers reiken schuin omhoog, naar de t en de y.',
    text: 'ttt yyy tyt yty ty yt het tot tijd test laat staat tekst typ yat het tot tijd',
  },
  {
    group: 'Bovenste rij',
    title: 'De bovenste rij',
    coach: 'Alle toetsen van de bovenste rij, samen met de thuisrij. Blijf terugkomen op de bultjes.',
    text: 'het rapport staat klaar op papier jij typt graag dit goede stuk tekst de hele dag',
  },
  {
    group: 'Onderste rij',
    title: 'v en m',
    coach: 'De wijsvingers reiken omlaag, naar de v en de m.',
    text: 'vvv mmm vmv mvm met maar mat vat warm mevrouw maat vvv mmm warm mevrouw',
  },
  {
    group: 'Onderste rij',
    title: 'b en n',
    coach: 'De wijsvingers reiken schuin omlaag, naar de b en de n.',
    text: 'bbb nnn bnb nbn ben nab ban neb bind band bank beet boon been nabij',
  },
  {
    group: 'Onderste rij',
    title: 'c en komma',
    coach: 'De linkermiddelvinger doet de c. De rechtermiddelvinger doet de komma.',
    text: 'ccc ,,, c,c ,c, cacao, coach, loc, choc, cacao, coach, ccc ,,, cacao, coach,',
  },
  {
    group: 'Onderste rij',
    title: 'x en punt',
    coach: 'De ringvingers doen de x en de punt.',
    text: 'xxx ... x.x .x. extra taxi lex. examen. exact. extra taxi. examen. exact.',
  },
  {
    group: 'Onderste rij',
    title: 'z en schuine streep',
    coach: 'De pinken doen de z en de schuine streep.',
    text: 'zzz /// z/z /z/ ze zo zak zus zie zijn zon zeker zuinig ze/zo zak/zus zon/zijn',
  },
  {
    group: 'Woorden en zinnen',
    title: 'Woorden',
    coach: 'Woorden met alle letters. Kijk naar het scherm, niet naar je handen.',
    text: 'extra quiz zaak taxi bureau brief formulier vrijdag provincie chocolade ongeveer jongen meisje water fiets school gemeente besluit verslag notulen agenda bijlage systeem',
  },
  {
    group: 'Woorden en zinnen',
    title: 'Hoofdletters',
    coach: 'Hoofdletters maak je met Shift. Gebruik de pink van de andere hand, niet de pink die de letter typt.',
    text: 'Amsterdam Den Haag Utrecht Rotterdam Groningen Maastricht De Brief Ligt Klaar.',
  },
  {
    group: 'Woorden en zinnen',
    title: 'Cijfers',
    coach: 'De cijfers staan op de rij boven de letters. Elke vinger blijft in zijn eigen kolom.',
    text: 'het is 10 uur. zaal 24 heeft 56 stoelen. bel 1400 of kamer 378. postbus 9012.',
  },
  {
    group: 'Woorden en zinnen',
    title: 'Zinnen',
    coach: 'Korte zinnen, met hoofdletters en leestekens. Het vraagteken is Shift plus de schuine streep.',
    text: 'De brief ligt op het bureau. Wij sturen het verslag vandaag. De vergadering begint om tien uur. Kun je de bijlage nog nalezen? Het besluit staat in de notulen.',
  },
  {
    group: 'Woorden en zinnen',
    title: 'Een alinea',
    coach: 'Een langere tekst. Typ in een rustig tempo en ga na elke toets terug naar de thuisrij.',
    text: 'Een goede tekst is kort en duidelijk. Schrijf eerst wat de lezer moet weten, en zet daarna de toelichting. Lees de tekst nog een keer voordat je hem verstuurt. Zo voorkom je een extra ronde met vragen. Zet de kern vooraan, en bewaar de details voor het slot. Een lezer die haast heeft, moet het besluit in de eerste regels vinden.',
  },
]

for (const lesson of lessons) {
  if (lesson.text.length < 20) throw new Error(`${lesson.title} is te kort`)
  for (const char of lesson.text) {
    if (!knownChar(char)) throw new Error(`${lesson.title} heeft een onbekend teken: ${JSON.stringify(char)}`)
  }
}
