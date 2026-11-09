import { bootstrap } from '@shared/bootstrap'
import meta from './app.json'
import { App } from './App'
import { PdfHelp } from './Help'

bootstrap(<App />, meta, <PdfHelp />)
