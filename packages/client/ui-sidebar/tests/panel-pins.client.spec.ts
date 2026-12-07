// @vitest-environment jsdom
/** Sidebar launcher pins persist per panel id, restore in new instances, and ignore the fixed Plugins panel. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPanelPins } from '../src/client/panel-pins.ts'

const KEY = 'dsh.sidebar.panel-pins.v1'
const LEGACY_KEY = 'dsh.slot.manual-order.sidebar.panellist.v1'
const storedUnpinned = (): string[] => (JSON.parse(localStorage.getItem(KEY)!) as { unpinned: string[] }).unpinned
afterEach(() => { localStorage.clear(); vi.restoreAllMocks() })

describe('sidebar panel pins', () => {
  it('persists unpinned panel ids and restores them in a new instance', () => {
    const pins = createPanelPins()
    const listener = vi.fn()
    pins.unpinned.subscribe(listener)
    const initial = pins.unpinned.getSnapshot()
    expect(initial).toEqual([])
    expect(pins.unpinned.getSnapshot()).toBe(initial)
    pins.setPinned('notes', false)
    pins.setPinned('tasks', false)
    expect(pins.unpinned.getSnapshot()).toEqual(['notes', 'tasks'])
    expect(storedUnpinned()).toEqual(['notes', 'tasks'])
    expect(listener).toHaveBeenCalledTimes(2)
    expect(createPanelPins().unpinned.getSnapshot()).toEqual(['notes', 'tasks'])
    pins.setPinned('notes', true)
    expect(pins.unpinned.getSnapshot()).toEqual(['tasks'])
    expect(storedUnpinned()).toEqual(['tasks'])
  })

  it('ignores Plugins and repeated choices without republishing', () => {
    const pins = createPanelPins()
    pins.setPinned('notes', false)
    const snapshot = pins.unpinned.getSnapshot()
    const listener = vi.fn()
    pins.unpinned.subscribe(listener)
    pins.setPinned('plugins', false)
    pins.setPinned('notes', false)
    pins.setPinned('absent', true)
    expect(pins.unpinned.getSnapshot()).toBe(snapshot)
    expect(listener).not.toHaveBeenCalled()
  })

  it('keeps ids of panels that are not registered', () => {
    const pins = createPanelPins()
    pins.setPinned('removed-plugin', false)
    pins.setPinned('notes', false)
    expect(pins.unpinned.getSnapshot()).toEqual(['removed-plugin', 'notes'])
  })

  it('ignores the legacy manual-order stored list instead of restoring it', () => {
    localStorage.setItem(LEGACY_KEY, JSON.stringify({ unpinned: ['notes'] }))
    const pins = createPanelPins()
    const snapshot = pins.unpinned.getSnapshot()
    expect(snapshot).toEqual([])
    expect(pins.unpinned.getSnapshot()).toBe(snapshot)
    pins.setPinned('notes', false)
    expect(pins.unpinned.getSnapshot()).toEqual(['notes'])
  })

  it('heals a stored value that is not a string list', () => {
    localStorage.setItem(KEY, JSON.stringify({ unpinned: 7 }))
    const pins = createPanelPins()
    expect(pins.unpinned.getSnapshot()).toEqual([])
    expect(storedUnpinned()).toEqual([])
  })
})
