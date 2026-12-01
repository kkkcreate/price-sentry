export type Platform = '淘宝' | '天猫' | '京东'
export interface ProductResolution {
  platform: Platform
  externalId: string
  url: string
  title: string | null
  titleSource: 'page' | 'provider' | 'share' | null
  imageUrl: string | null
  shopName: string | null
  price: number | null
  priceLabel: string
  promotion: string
  status: 'unknown'
  source: 'public-page' | 'share-link' | 'dataoke'
  fetchedAt: string
  warnings: string[]
}
