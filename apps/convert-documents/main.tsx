import { bootstrap } from '@shared/bootstrap'
import meta from './app.json'
import { App } from './App'
import { DocumentHelp } from './Help'

bootstrap(<App />, meta, <DocumentHelp />)
