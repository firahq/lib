// import mousetrap from 'mousetrap';
// import 'mousetrap-global-bind';
import './_mousetrap'
import { use_keyboard } from './use keyboard'

const { max } = Math

const shift_keys_map = {
  '!': 'shift+1',
  '@': 'shift+2',
  '#': 'shift+3',
  $: 'shift+4',
  '%': 'shift+5',
  '^': 'shift+6',
  '&': 'shift+7',
  '*': 'shift+8',
  '(': 'shift+9',
  ')': 'shift+0',
  _: 'shift+-',
  // "+": "shift+=", // could not work, use shift+= instead
  '~': 'shift+`',
  ':': 'shift+;',
  '"': "shift+'",
  '<': 'shift+,',
  '>': 'shift+.',
  '?': 'shift+/',
  '{': 'shift+[',
  '}': 'shift+]',
  '|': 'shift+\\',
}

type shortcutid = number
type action = (event: KeyboardEvent) => void

let shortcutid: shortcutid = 0
const bindings: Map<
  shortcutid,
  { shortcut: string; action: action; priority: number }
> = new Map()
const shortcuts: Map<string, Set<shortcutid>> = new Map()

function call(shortcut: string, event: KeyboardEvent) {
  // only shortcuts of highest priority will be fired
  const highest_priority = max(
    ...map(
      shortcuts.get(shortcut),
      (shortcutid) => bindings.get(shortcutid)?.priority,
    ),
  )

  for (const shortcutid of shortcuts.get(shortcut) ?? []) {
    const binding = bindings.get(shortcutid)
    if (binding?.priority == highest_priority) {
      binding?.action(event)
    }
  }
}

function normalize(shortcut: string) {
  let normalized_shortcut = shortcut
  for (const [key, shift_key] of Object.entries(shift_keys_map)) {
    normalized_shortcut = normalized_shortcut.replaceAll(key, shift_key)
  }
  return normalized_shortcut
}

export function bind(
  shortcut: string,
  action: action,
  {
    prevent_default = true,
    stop_propagation = true,
    global = true,
    priority = 0,
    when = true,
  }: use_keyboard = {},
): number {
  shortcut = normalize(shortcut)
  let handler = (e) => {
    if (is(when, 'function') && !when() || is(when, 'boolean') && !when) {
      return
    }

    prevent_default && e.preventDefault?.()
    stop_propagation && e.stopPropagation?.()

    action(e)
  }

  if (!shortcuts.has(shortcut)) {
    shortcuts.set(shortcut, new Set())
  }
  shortcuts.get(shortcut)?.add(shortcutid)
  bindings.set(shortcutid, { shortcut, action: handler, priority })

  // it will work whether it overrides or not
  if (global) {
    mousetrap.bindGlobal(shortcut, (event: KeyboardEvent) => {
      call(shortcut, event)
    })
  } else {
    mousetrap.bind(shortcut, (event: KeyboardEvent) => {
      call(shortcut, event)
    })
  }

  return shortcutid++
}

export function unbind(shortcutid: number) {
  const { shortcut } = bindings.get(shortcutid)!

  shortcuts.get(shortcut)?.delete(shortcutid)
  bindings.delete(shortcutid)

  if (shortcuts.get(shortcut)?.size == 0) {
    // @ts-expect-error
    mousetrap.unbind(shortcut)
  }
}
