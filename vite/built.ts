import type { Plugin } from 'vite'

const virtualId = 'virtual:built'
const resolvedId = '\0virtual:built'

export function builtStamp(): Plugin {
  const label = formatBuiltOn(process.env.BUILT_ON)
  return {
    name: 'built-stamp',
    resolveId(id) {
      if (id === virtualId) return resolvedId
      return null
    },
    load(id) {
      if (id !== resolvedId) return null
      return `export default ${JSON.stringify(label)}\n`
    },
  }
}

function formatBuiltOn(stamp: string | undefined) {
  const date = stamp ? new Date(stamp) : new Date()
  return new Intl.DateTimeFormat('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Amsterdam',
  }).format(date)
}
