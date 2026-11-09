const slugPattern = /^[a-z0-9-]+$/

export function readStorePick(): string[] | null {
  const content = document.querySelector('meta[name="store-pick"]')?.getAttribute('content')
  if (!content) return null
  const slugs = content.split(',')
  if (slugs.length === 0 || slugs.some((slug) => !slugPattern.test(slug))) return null
  return slugs
}

export function withStorePick(html: string, slugs: string[]) {
  if (slugs.length === 0 || slugs.some((slug) => !slugPattern.test(slug))) {
    throw new Error('Kies minstens één app.')
  }
  const headEnd = html.search(/<\/head>/i)
  if (headEnd === -1) {
    throw new Error('Een eigen selectie kan alleen vanaf de gepubliceerde pagina.')
  }
  let head = html.slice(0, headEnd).replace(/<meta name="store-pick" content="[a-z0-9,-]*">/g, '')
  const marker = '<meta http-equiv="Content-Security-Policy"'
  const at = head.indexOf(marker)
  const end = at === -1 ? -1 : head.indexOf('>', at)
  if (end === -1) {
    throw new Error('Een eigen selectie kan alleen vanaf de gepubliceerde pagina.')
  }
  const unique = slugs.filter((slug, index) => slugs.indexOf(slug) === index)
  const meta = `<meta name="store-pick" content="${unique.join(',')}">`
  head = `${head.slice(0, end + 1)}${meta}${head.slice(end + 1)}`
  return head + html.slice(headEnd)
}
