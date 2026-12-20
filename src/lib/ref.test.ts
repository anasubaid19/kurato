import { expect, test } from 'bun:test'
import { cleanRef, goHref } from './ref'

test('cleanRef keeps short lowercase tags and drops everything else', () => {
  expect(cleanRef('IG')).toBe('ig')
  expect(cleanRef(' wa_story-1 ')).toBe('wa_story-1')
  expect(cleanRef('a b')).toBeNull()
  expect(cleanRef('<script>')).toBeNull()
  expect(cleanRef('x'.repeat(21))).toBeNull()
  expect(cleanRef(undefined)).toBeNull()
  expect(cleanRef(5)).toBeNull()
})

test('goHref carries the ref only when there is one', () => {
  expect(goHref(3)).toBe('/go/3')
  expect(goHref(3, 'ig')).toBe('/go/3?ref=ig')
})

test('goHref ignores invalid refs', () => {
  expect(goHref(3, 'bad x')).toBe('/go/3')
})
