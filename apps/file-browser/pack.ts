import { downloadBlob } from '@shared/_components'
import JSZip from 'jszip'
import type { Node } from './model'

export async function zipNodes(nodes: Node[]) {
  const out = new JSZip()
  const files = nodes.filter((node) => node.kind === 'file' && node.file)
  if (files.length === 0) throw new Error('Er is niets om in een zip te zetten.')
  for (const node of files) {
    if (!node.file) continue
    out.file(node.path, node.file)
  }
  for (const node of nodes) {
    if (node.kind !== 'folder') continue
    const prefix = `${node.path}/`
    if (!files.some((file) => file.path.startsWith(prefix))) out.folder(node.path)
  }
  return out.generateAsync({ type: 'blob' })
}

export function saveNode(node: Node) {
  if (node.kind !== 'file' || !node.file) throw new Error(`Ontbreekt: ${node.path}`)
  downloadBlob(node.file, node.name)
}
