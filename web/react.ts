import { useEffect, useLayoutEffect, useState, useRef } from 'react'
import { use_keyboard } from 'lib/web/use keyboard'
import { use_sync_theme } from 'lib/web/use sync theme'
import { use_window_active } from 'lib/web/use window active'
import { use_variants } from 'lib/web/use variants'
import { use_event } from 'lib/web/use event'
import { use_mouse_glitch } from 'lib/web/use mouse glitch'

export * from 'lib/web/use keyboard'
export * from 'lib/web/use sync theme'
export * from 'lib/web/use window active'
export * from 'lib/web/use variants'
export * from 'lib/web/use event'
export * from 'lib/web/use mouse glitch'

export function use_ref<T>(initial_value?: T) {
  const ref = useRef<T>(initial_value)

  ref.set = (new_value: any) => (ref.current = new_value)

  return ref
}

type ref<T> =
  | ((value: T | null) => void)
  | { current: T | null }
  | null
  | undefined

export function forward<T>(...refs: ref<T>[]): { current: T | null } {
  let current: T | null = null

  return new Proxy(
    { current },
    {
      get(_target, property) {
        if (property == 'hasOwnProperty') {
          return () => true
        } 

        return property == 'current' ? current : undefined
      },
      set(_target, property, value: T | null) {
        if (property != 'current') return false

        current = value
        refs.forEach((ref) => {
          if (typeof ref == 'function') {
            handle(() => ref(value))
          } else if (ref) {
            handle(() => {
              ref.current = value
            })
          }
        })

        return true
      },
    },
  )
}

export function use_state<T>(
  initial_value?: T,
): [state: T, set_state: typeof set_state] {
  const current_state = use_ref(initial_value)
  const update = use_update()

  function set_state(
    new_value?:
      | T
      | Promise<T>
      | ((old_value: T) => T | Promise<T> | void | Promise<void>),
  ): void

  function set_state(...args) {
    let new_value
    if (args.length == 0) {
      new_value = toggle
    } else {
      ;[new_value] = args
    }

    if (is(new_value, 'function')) {
      new_value = new_value(current_state.current)
    }

    if (is(new_value, 'literal') && new_value == current_state.current) {
      return
    }

    if (is(new_value, Promise)) {
      new_value.then((v) => {
        set_state(v)
      })
      return
    }

    if (!is(new_value, 'undefined')) {
      current_state.current = new_value
    }

    update()
  }

  return [current_state.current, set_state]
}

function use_update() {
  const [, update] = useState(0)

  return () => update((v) => v + 1)
}

function toggle(v: boolean) {
  return !v
}

export let cleanups: Set<fn> = set()

export function use_effect(fn: fn, deps?: any[]) {
  useEffect(effect(fn), normalize_deps(deps))
}

export function use_mount(fn: fn) {
  use_effect(fn, [])
}

export function use_layout_effect(fn: fn, deps?: any[]) {
  useLayoutEffect(effect(fn), normalize_deps(deps))
}

function effect(fn: fn) {
  return () => {
    cleanups = set()

    let effect_cleanup = fn()

    if (is(effect_cleanup, Promise)) {
      const promise = effect_cleanup
      effect_cleanup = () => {
        promise.then((fn) => fn?.())
      }
    }

    cleanups.add(effect_cleanup)

    let current_cleanups = cleanups

    // remove after sync op, in case effect b runs before promise callbacks
    // cleanup explicitly iff you call sth after await
    cleanups = set()

    return () => {
      for (const cleanup of current_cleanups) {
        cleanup?.()
      }
    }
  }
}

function normalize_deps(deps?: any[]) {
  if (!is_given(deps)) {
    return nil
  } else {
    return [JSON.stringify(deps)]
  }
}

export function use_debug(...args) {
  use_effect(() => {
    log(...args)
  }, [args])
}

export function set_timeout(fn: fn, delay: number) {
  const timer = setTimeout(fn, delay)

  cleanups.add(() => clearTimeout(timer))

  return timer
}

export function set_interval(fn: fn, interval: number) {
  const timer = setInterval(fn, interval)

  cleanups.add(() => clearInterval(timer))

  return timer
}

type event =
  | keyof HTMLElementEventMap
  | keyof WindowEventMap
  | keyof DocumentEventMap

export function listen(event: event, fn: (e: Event) => any, ref: any = window) {
  const element = ref.current ?? ref

  if (!element) {
    return
  }

  element.addEventListener(event, fn)

  cleanups.add(() => element.removeEventListener(event, fn))
}

/**
 * usage: focus={flag(focus == index)}
 */
export function flag(v: boolean | undefined | nil) {
  if (v) {
    return ''
  } else {
    return nil
  } 
}

type use_ref = typeof use_ref
type use_state = typeof use_state
type use_effect = typeof use_effect
type use_mount = typeof use_mount
type use_layout_effect = typeof use_layout_effect
type use_debug = typeof use_debug
type set_timeout = typeof set_timeout
type set_interval = typeof set_interval
type listen = typeof listen
type use_keyboard = typeof use_keyboard
type use_sync_theme = typeof use_sync_theme
type use_window_active = typeof use_window_active
type use_variants = typeof use_variants
type use_event = typeof use_event
type use_mouse_glitch = typeof use_mouse_glitch
type forward = typeof forward
type flag = typeof flag
declare global {
  var use_ref: use_ref
  var use_state: use_state
  var use_effect: use_effect
  var use_mount: use_mount
  var use_layout_effect: use_layout_effect
  var use_debug: use_debug
  var set_timeout: set_timeout
  var set_interval: set_interval
  var listen: listen
  var use_keyboard: use_keyboard
  var use_sync_theme: use_sync_theme
  var use_window_active: use_window_active
  var use_variants: use_variants
  var use_event: use_event
  var use_mouse_glitch: use_mouse_glitch
  var forward: forward
  var flag: flag
}
