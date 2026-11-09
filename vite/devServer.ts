import path from 'node:path'
import type { Plugin } from 'vite'

const storeIndex = `/store/index.html`
const styleIndex = `/style/index.html`

export function devServer(): Plugin {
  return {
    name: 'dev-server',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') req.url = storeIndex
        if (req.url === '/style.html') req.url = styleIndex
        next()
      })
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const filename = ctx.filename?.split(path.sep).join('/')
        const base = filename?.endsWith(storeIndex) ? '/store/' : filename?.endsWith(styleIndex) ? '/style/' : ''
        if (!base || html.includes('<base ')) return html
        return html.replace('<head>', `<head>\n    <base href="${base}">`)
      },
    },
  }
}
