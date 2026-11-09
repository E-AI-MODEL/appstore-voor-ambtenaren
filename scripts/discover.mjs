import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { githubRepo } from './githubRepo.mjs'

const slugPattern = /^[a-z0-9-]+$/

export function readSite(root) {
  const file = path.join(root, 'site.json')
  let parsed
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    throw new Error(`Cannot read site.json: ${error instanceof Error ? error.message : error}`)
  }
  if (typeof parsed?.name !== 'string' || parsed.name.trim() === '') {
    throw new Error('site.json name is required')
  }
  if (typeof parsed.url !== 'string' || !/^https?:\/\//.test(parsed.url)) {
    throw new Error('site.json url must start with http:// or https://')
  }
  return { name: parsed.name, url: parsed.url, github: githubRepo(parsed.github) }
}

export function discoverApps(root) {
  const appsDir = path.join(root, 'apps')
  let entries
  try {
    entries = readdirSync(appsDir, { withFileTypes: true })
  } catch {
    throw new Error('apps/ directory is missing')
  }

  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const slug = entry.name
      if (!slugPattern.test(slug)) {
        throw new Error(`App folder "${slug}" must match ${slugPattern}`)
      }
      const metaPath = path.join(appsDir, slug, 'app.json')
      let meta
      try {
        meta = JSON.parse(readFileSync(metaPath, 'utf8'))
      } catch (error) {
        throw new Error(`Cannot read apps/${slug}/app.json: ${error instanceof Error ? error.message : error}`)
      }
      if (typeof meta.title !== 'string' || meta.title.trim() === '') {
        throw new Error(`apps/${slug}/app.json needs a title`)
      }
      if (typeof meta.description !== 'string' || meta.description.trim() === '') {
        throw new Error(`apps/${slug}/app.json needs a description`)
      }
      if (meta.version !== undefined && typeof meta.version !== 'string') {
        throw new Error(`apps/${slug}/app.json version must be a string`)
      }
      if (!Array.isArray(meta.tags)) {
        throw new Error(`apps/${slug}/app.json needs a tags array`)
      }
      const tags = []
      for (const tag of meta.tags) {
        if (typeof tag !== 'string' || tag.trim() === '') {
          throw new Error(`apps/${slug}/app.json tags must be non-empty strings`)
        }
        const value = tag.trim()
        if (tags.includes(value)) throw new Error(`apps/${slug}/app.json repeats the tag ${value}`)
        tags.push(value)
      }
      return {
        slug,
        title: meta.title,
        description: meta.description,
        version: meta.version,
        tags,
      }
    })
}
