import { decodeBase64 } from './decode'

const compiled = new Map<string, Promise<WebAssembly.Module>>()

export async function loadModule(
  base64: string,
  imports?: WebAssembly.Imports,
): Promise<WebAssembly.Instance> {
  let module = compiled.get(base64)
  if (!module) {
    const encoded = decodeBase64(base64)
    const bytes = new ArrayBuffer(encoded.byteLength)
    new Uint8Array(bytes).set(encoded)
    module = WebAssembly.compile(bytes)
    compiled.set(base64, module)
  }
  return WebAssembly.instantiate(await module, imports)
}
