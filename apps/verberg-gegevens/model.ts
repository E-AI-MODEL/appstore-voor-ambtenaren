import { decodeBase64 } from '@shared/wasm/decode'
import * as ort from 'onnxruntime-web/wasm'
import wasmBase64 from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd.wasm'
import type { TokenClassifier } from './rampart/classifier'
import modelBase64 from './model_q4.onnx'
import { contentTokens, encode } from './tokenizer'

const wasmFile = 'ort-wasm-simd.wasm'
const labels = [
  'O',
  'B-GIVEN_NAME',
  'I-GIVEN_NAME',
  'B-SURNAME',
  'I-SURNAME',
  'B-EMAIL',
  'I-EMAIL',
  'B-PHONE',
  'I-PHONE',
  'B-URL',
  'I-URL',
  'B-TAX_ID',
  'I-TAX_ID',
  'B-BANK_ACCOUNT',
  'I-BANK_ACCOUNT',
  'B-ROUTING_NUMBER',
  'I-ROUTING_NUMBER',
  'B-GOVERNMENT_ID',
  'I-GOVERNMENT_ID',
  'B-PASSPORT',
  'I-PASSPORT',
  'B-DRIVERS_LICENSE',
  'I-DRIVERS_LICENSE',
  'B-BUILDING_NUMBER',
  'I-BUILDING_NUMBER',
  'B-STREET_NAME',
  'I-STREET_NAME',
  'B-SECONDARY_ADDRESS',
  'I-SECONDARY_ADDRESS',
  'B-CITY',
  'I-CITY',
  'B-STATE',
  'I-STATE',
  'B-ZIP_CODE',
  'I-ZIP_CODE',
]

let sessionPromise: Promise<ort.InferenceSession> | null = null
let tail: Promise<unknown> = Promise.resolve()

export function loadClassifier(): Promise<TokenClassifier> {
  return exclusive(async () => {
    const session = await loadSession()
    const classifier: TokenClassifier = (text) => exclusive(() => classify(session, text))
    classifier.countTokens = (text) => contentTokens(text).length
    classifier.tokenize = (text) => contentTokens(text)
    return classifier
  })
}

function loadSession() {
  sessionPromise ??= createSession()
  return sessionPromise
}

async function createSession() {
  const wasm = decodeBase64(wasmBase64)
  const model = decodeBase64(modelBase64)
  ort.env.wasm.numThreads = 1
  ort.env.wasm.simd = true
  ort.env.wasm.proxy = false
  ort.env.wasm.wasmPaths = { [wasmFile]: `embedded:${wasmFile}` }
  const restoreFetch = serveEmbeddedWasm(wasm)
  try {
    return await ort.InferenceSession.create(model, { executionProviders: ['wasm'] })
  } catch (error) {
    sessionPromise = null
    console.error(error)
    throw new Error('Het model kon niet starten. Herlaad de pagina en probeer het opnieuw.')
  } finally {
    restoreFetch()
  }
}

async function classify(session: ort.InferenceSession, text: string) {
  const { ids, tokens } = encode(text)
  if (tokens.length === 0) return []
  const length = ids.length
  const shape: [number, number] = [1, length]
  const outputs = await session.run({
    input_ids: new ort.Tensor('int64', BigInt64Array.from(ids.map((id) => BigInt(id))), shape),
    attention_mask: new ort.Tensor('int64', new BigInt64Array(length).fill(1n), shape),
    token_type_ids: new ort.Tensor('int64', new BigInt64Array(length), shape),
  })
  const outputName = session.outputNames[0]
  const logits = outputName ? outputs[outputName] : undefined
  if (!logits || logits.data.length === 0) throw new Error('Het model gaf geen resultaat terug.')
  const classes = logits.dims[2] ?? labels.length
  const data = logits.data
  const rows = []
  for (let index = 1; index < length - 1; index += 1) {
    const offset = index * classes
    let best = 0
    let bestLogit = -Infinity
    for (let label = 0; label < classes; label += 1) {
      const value = Number(data[offset + label])
      if (value > bestLogit) {
        bestLogit = value
        best = label
      }
    }
    let sum = 0
    for (let label = 0; label < classes; label += 1) sum += Math.exp(Number(data[offset + label]) - bestLogit)
    const score = sum === 0 ? 0 : 1 / sum
    rows.push({
      entity: labels[best] ?? 'O',
      score,
      word: tokens[index - 1] ?? '',
      index,
      start: 0,
      end: 0,
    })
  }
  return rows
}

function exclusive<T>(job: () => Promise<T>): Promise<T> {
  const run = tail.then(job, job)
  tail = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

function serveEmbeddedWasm(bytes: Uint8Array) {
  const previous = globalThis.fetch
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (url.startsWith('embedded:')) {
      return new Response(bytes.slice(), { status: 200, headers: { 'Content-Type': 'application/wasm' } })
    }
    if (previous) return previous(input, init)
    throw new Error('Deze pagina laadt niets van internet.')
  }) as typeof fetch
  return () => {
    globalThis.fetch = previous
  }
}
