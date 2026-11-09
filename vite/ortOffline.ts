import type { Plugin } from 'vite'

export function ortOffline(): Plugin {
  return {
    name: 'ort-offline',
    transform(code, id) {
      if (!id.includes('onnxruntime-web') || !code.includes('instantiateStreaming')) return null
      return code.replaceAll('instantiateStreaming', 'instantiateNotUsed')
    },
  }
}
