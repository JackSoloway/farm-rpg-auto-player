type Item = { name: string; imageUrl: string }
type Drop = Item & { itemId: number }
export type Seed = Item & {
  seedItemId: number
  cropMultiplier: number
  purchasableSeed: boolean
  extraDrops: Drop[]
}
export type Crop = Item & { cropItemId: number; seeds: Seed[] }

function validItem(item: Item, id: number) {
  return Number.isSafeInteger(id) && id > 0 && typeof item.name === 'string'
    && item.imageUrl === `/api/items/${id}/icon`
}

function validCrop(crop: Crop) {
  return validItem(crop, crop?.cropItemId) && Array.isArray(crop.seeds)
    && crop.seeds.every(seed => validItem(seed, seed?.seedItemId)
      && Number.isInteger(seed.cropMultiplier) && seed.cropMultiplier > 0
      && typeof seed.purchasableSeed === 'boolean' && Array.isArray(seed.extraDrops)
      && seed.extraDrops.every(drop => validItem(drop, drop?.itemId)))
}

export async function loadCrops(token: string, signal: AbortSignal): Promise<Crop[] | null> {
  const response = await fetch('/farm/crops', {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    signal,
  })
  if (response.status === 401 || response.status === 403) return null
  if (!response.ok) throw new Error('Catalog unavailable')
  const data: unknown = await response.json()
  if (!Array.isArray(data) || !data.every(validCrop)) throw new Error('Invalid catalog')
  return data
}

export async function loadIcon(path: string, token: string, signal: AbortSignal) {
  const response = await fetch(path, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
    redirect: 'error',
  })
  if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/')) {
    throw new Error('Icon unavailable')
  }
  return response.blob()
}
