export type Notice = { kind: 'info' | 'success' | 'warning' | 'error'; text: string }

export function Status({ notice }: { notice: Notice | null }) {
  if (!notice) return null
  return <p class={`status ${notice.kind}`}>{notice.text}</p>
}
