import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

const virtualId = 'virtual:integrity'
const resolvedId = '\0virtual:integrity'

export function integrityMap(): Plugin {
  return {
    name: 'integrity-map',
    resolveId(id) {
      if (id === virtualId) return resolvedId
      return null
    },
    load(id) {
      if (id !== resolvedId) return null
      const file = path.resolve('build/integrity.json')
      const source =
        process.env.BUILD_TARGET === 'store' && existsSync(file) ? readFileSync(file, 'utf8') : '{}\n'
      return `export default ${source}`
    },
  }
}
