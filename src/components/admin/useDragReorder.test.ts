import { expect, test } from 'bun:test'
import { moveBefore } from './useDragReorder'

test('moves an item down onto a later target', () => {
  expect(moveBefore([1, 2, 3, 4], 1, 3)).toEqual([2, 3, 1, 4])
})

test('moves an item up onto an earlier target', () => {
  expect(moveBefore([1, 2, 3, 4], 4, 2)).toEqual([1, 4, 2, 3])
})

test('returns null when nothing changes or ids are unknown', () => {
  expect(moveBefore([1, 2, 3], 2, 2)).toBeNull()
  expect(moveBefore([1, 2, 3], 9, 2)).toBeNull()
})
