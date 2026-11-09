import { bootstrap } from '@shared/bootstrap'
import meta from './app.json'
import { App } from './App'
import { ConceptHelp } from './Help'

bootstrap(<App />, meta, <ConceptHelp />)
