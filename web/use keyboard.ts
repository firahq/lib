import { bind, unbind } from 'lib/web/keyboard'

export type use_keyboard = Partial<{
  prevent_default: boolean
  stop_propagation: boolean
  global: boolean
  priority: number
  when: boolean | fn
  // when: boolean | ((...args: any) => boolean)
}>

/**
 * Bind an action to a shortcut
 *
 * multiple actions can bind to the same shortcut simultaneously
 *
 * global: fire the shortcut even inside an input/textarea/select
 *
 * all flags default to on
 */
export function use_keyboard(
  shortcut: string,
  action: (event: KeyboardEvent) => void,
  options: use_keyboard = {},
) {
  use_effect(() => {
    const shortcutid = bind(
      shortcut,
      action,
      options,
    )

    return () => unbind(shortcutid)
  })
}
