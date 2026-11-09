import { bootstrap } from '@shared/bootstrap'
import meta from './app.json'
import { App } from './App'
import { EditHelp } from './Help'

bootstrap(<App />, meta, <EditHelp />)
