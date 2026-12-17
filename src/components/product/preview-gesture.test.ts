import { expect, test } from 'bun:test'
import { type GestureEvent, type GestureState, gesture } from './preview-gesture'

const run = (...events: GestureEvent[]) =>
  events.reduce<GestureState>((state, event) => gesture(state, event), 'idle')
const down = { type: 'down' } as const
const hold = { type: 'hold' } as const
const up = { type: 'up' } as const

test('tap leaves the link to open', () => {
  expect(run(down, up)).toBe('idle')
})

test('holding shows the preview', () => {
  expect(run(down, hold)).toBe('previewing')
})

test('releasing after a hold suppresses exactly one click', () => {
  expect(run(down, hold, up)).toBe('suppress-click')
  expect(run(down, hold, up, { type: 'click' })).toBe('idle')
})

test('scrolling cancels before the hold fires', () => {
  expect(run(down, { type: 'move', distance: 12 }, hold)).toBe('idle')
})

test('small jitter does not cancel', () => {
  expect(run(down, { type: 'move', distance: 6 }, hold)).toBe('previewing')
})

test('pointer cancel resets', () => {
  expect(run(down, { type: 'cancel' })).toBe('idle')
})
