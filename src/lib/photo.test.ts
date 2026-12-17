import { expect, test } from 'bun:test'
import { photoError } from './photo'

test('accepts jpg, png and webp', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp'])
    expect(photoError({ type, size: 1000 })).toBeNull()
})

test('rejects other file types with the accepted formats in the message', () => {
  expect(photoError({ type: 'application/pdf', size: 1000 })).toBe(
    'Foto harus JPG, PNG, atau WebP.',
  )
})

test('rejects files over 5 MB', () => {
  expect(photoError({ type: 'image/png', size: 5 * 1024 * 1024 + 1 })).toBe(
    'Ukuran foto maksimal 5 MB.',
  )
})
