import { bootstrap } from '@shared/bootstrap'
import meta from './app.json'
import { App } from './App'
import { DuplicateHelp } from './Help'

bootstrap(<App />, meta, <DuplicateHelp />)
