import { bootstrap } from '@shared/bootstrap'
import meta from './app.json'
import { App } from './App'
import { RenameHelp } from './Help'

bootstrap(<App />, meta, <RenameHelp />)
