const pattern = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?\/[A-Za-z0-9._-]{1,100}$/

export function isGithubRepo(value) {
  if (typeof value !== 'string' || !pattern.test(value)) return false
  const name = value.split('/')[1]
  return name !== '.' && name !== '..'
}

export function githubRepo(value) {
  if (value === undefined || value === '') return ''
  if (!isGithubRepo(value)) {
    throw new Error('site.json github must be owner/repo or an empty string')
  }
  return value
}
