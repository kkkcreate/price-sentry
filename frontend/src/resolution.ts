export interface ProductResolution {
  platform: '淘宝' | '天猫' | '京东'; externalId: string; url: string
  title: string | null; titleSource: 'page' | 'provider' | 'share' | null
  imageUrl: string | null; shopName: string | null; price: number | null
  priceLabel: string; promotion: string; status: 'unknown'
  source: 'public-page' | 'share-link' | 'dataoke'; fetchedAt: string; warnings: string[]
}
export const sourceText = { 'public-page': '商品公开页面', 'share-link': '分享链接', dataoke: '大淘客数据接口' }
export const titleSourceText = { page: '商品页面', provider: '数据接口', share: '分享文案（待核对）' }
export function isSafeProductImage(input: unknown): input is string {
  if (typeof input !== 'string') return false
  try {
    const url = new URL(input)
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && ['alicdn.com', '360buyimg.com', 'jd.com'].some(d => url.hostname === d || url.hostname.endsWith(`.${d}`))
  } catch { return false }
}
export function isResolution(input: unknown): input is ProductResolution {
  if (!input || typeof input !== 'object') return false
  const r = input as ProductResolution
  const nullableString = (v: unknown) => v === null || typeof v === 'string'
  if (!['淘宝', '天猫', '京东'].includes(r.platform) || typeof r.externalId !== 'string' || !/^\d{1,30}$/.test(r.externalId)) return false
  const canonical = r.platform === '京东' ? `https://item.jd.com/${r.externalId}.html` : `https://${r.platform === '天猫' ? 'detail.tmall.com' : 'item.taobao.com'}/item.htm?id=${r.externalId}`
  return r.url === canonical && nullableString(r.title) && nullableString(r.shopName) && [null, 'page', 'provider', 'share'].includes(r.titleSource) &&
    (r.imageUrl === null || isSafeProductImage(r.imageUrl)) && (r.price === null || Number.isSafeInteger(r.price) && r.price > 0 && r.price <= 100000000) &&
    typeof r.priceLabel === 'string' && typeof r.promotion === 'string' && r.status === 'unknown' && ['public-page', 'share-link', 'dataoke'].includes(r.source) &&
    typeof r.fetchedAt === 'string' && Number.isFinite(Date.parse(r.fetchedAt)) && Array.isArray(r.warnings) && r.warnings.every(v => typeof v === 'string')
}
export async function resolveProduct(content: string, platform: string, signal: AbortSignal): Promise<ProductResolution> {
  let response: Response
  try {
    response = await fetch('/api/product-resolutions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content, platform }), signal })
  } catch (error) {
    if (signal.aborted) throw error
    throw new Error('无法连接商品解析服务，请确认后端已启动。')
  }
  let body: unknown
  try { body = await response.json() } catch { throw new Error('解析服务未返回有效数据，请确认后端及 /api 代理已启动。') }
  if (!response.ok) {
    const message = (body as { message?: unknown })?.message
    throw new Error(typeof message === 'string' ? message : '商品信息获取失败，请稍后重试。')
  }
  if (!isResolution(body)) throw new Error('商品信息格式不完整，尚未添加，请稍后重试。')
  return body
}
