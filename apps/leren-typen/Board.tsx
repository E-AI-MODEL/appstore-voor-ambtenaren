import { columnOf, type Target } from './keys'

const ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
]

export function Board({ target, miss }: { target: Target | null; miss: boolean }) {
  return (
    <div class="type-board" aria-hidden="true">
      {ROWS.map((row, index) => (
        <div class={`type-row row-${index + 1}`} key={row[0]}>
          {row.map((key) => (
            <Key key={key} id={key} label={key} target={target} miss={miss} />
          ))}
        </div>
      ))}
      <div class="type-row">
        <Key id="shift-left" label="Shift" wide target={target} miss={miss} shift="left" />
        <Key id=" " label="" space target={target} miss={miss} />
        <Key id="shift-right" label="Shift" wide target={target} miss={miss} shift="right" />
      </div>
    </div>
  )
}

function Key({
  id,
  label,
  target,
  miss,
  wide,
  space,
  shift,
}: {
  id: string
  label: string
  target: Target | null
  miss: boolean
  wide?: boolean
  space?: boolean
  shift?: 'left' | 'right'
}) {
  const column = shift === 'left' ? 'pinky-l' : shift === 'right' ? 'pinky-r' : columnOf(id)
  const active = shift ? target?.shift === shift : target?.key === id
  const names = ['type-key', column, wide ? 'wide' : '', space ? 'space' : '', id === 'f' || id === 'j' ? 'home' : '']
  if (active) names.push(miss ? 'bad' : 'next')
  return <span class={names.filter(Boolean).join(' ')}>{label}</span>
}
