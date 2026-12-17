import { expect, test } from 'bun:test'
import { searchProducts } from './search'

const categories = [
  { id: 1, name: 'Alat Dapur' },
  { id: 2, name: 'Alat Olahraga' },
]
const products = [
  { categoryId: 1, name: 'Panci stainless 20cm' },
  { categoryId: 1, name: 'Talenan kayu jati' },
  { categoryId: 2, name: 'Matras yoga' },
]
const names = (query: string) => searchProducts(products, categories, query).map((p) => p.name)

test('matches part of a product name, ignoring case', () => {
  expect(names('PAN')).toEqual(['Panci stainless 20cm'])
})

test('requires every word, in any order', () => {
  expect(names('jati talenan')).toEqual(['Talenan kayu jati'])
  expect(names('jati panci')).toEqual([])
})

test('matches by category name', () => {
  expect(names('olahraga')).toEqual(['Matras yoga'])
})

test('returns nothing for a blank query', () => {
  expect(names('   ')).toEqual([])
})
