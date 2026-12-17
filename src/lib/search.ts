/** Barang yang nama atau nama kategorinya memuat semua kata di `query`. */
export function searchProducts<P extends { categoryId: number; name: string }>(
  products: readonly P[],
  categories: readonly { id: number; name: string }[],
  query: string,
): P[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const categoryName = new Map(categories.map((c) => [c.id, c.name]))
  return products.filter((product) => {
    const text = `${product.name} ${categoryName.get(product.categoryId) ?? ''}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}
