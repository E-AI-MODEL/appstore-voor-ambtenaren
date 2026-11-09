export function discoverApps(root: string): Array<{
  slug: string
  title: string
  description: string
  version?: string
}>

export function readSite(root: string): { name: string; url: string }
