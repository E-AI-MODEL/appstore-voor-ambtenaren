import { bootstrap } from '@shared/bootstrap'
import meta from './app.json'
import { App } from './App'
import { DrawHelp } from './Help'

bootstrap(<App />, meta, <DrawHelp />)
