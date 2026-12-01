import { isResolution, type ProductResolution } from './resolution'
export type Platform = '京东' | '淘宝' | '天猫'
export type ProductStatus = 'on_sale' | 'off_shelf' | 'unknown'
export type Art = 'headphone' | 'controller' | 'coffee' | 'speaker' | 'watch' | 'keyboard' | 'box'
export interface Snapshot { at: string; price: number }
export interface Product {
  id: string; key: string; url: string; name: string; spec: string; platform: Platform
  group: string; art: Art; price: number | null; original: number | null; target: number | null
  promotion: string; active: boolean; status: ProductStatus; demo: boolean
  updatedAt: string | null; createdAt: string; history: Snapshot[]
  resolution?: ProductResolution
  rules: { price: boolean; promotion: boolean; shelf: boolean }
}
export interface Notice { id: string; productId: string; title: string; body: string; at: string; read: boolean; kind: 'price' | 'promotion' | 'shelf' | 'test' }
export interface Preferences { quiet: boolean; start: string; end: string; digest: boolean; interval: number }
export interface State { version: 1; products: Product[]; notices: Notice[]; preferences: Preferences }
export interface ProductInput { url: string; name: string; spec: string; group: string; target: number | null; resolution?: ProductResolution }
export const money = (cents: number | null) => cents === null ? '—' : new Intl.NumberFormat('zh-CN', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(cents / 100)
export const timestamp = (at: string | null) => at ? new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(at)) : '尚未采集'
export const isReached = (p: Product) => p.status === 'on_sale' && p.price !== null && p.target !== null && p.price <= p.target
export const dropAmount = (p: Product) => p.price !== null && p.original !== null ? Math.max(0, p.original - p.price) : 0
export const statusText = (p: Product) => !p.active ? '已暂停' : !p.demo ? p.resolution ? '已解析 · 待监控' : '待获取信息' : p.status === 'off_shelf' ? '已下架' : p.status === 'unknown' ? '状态未知' : isReached(p) ? '已达目标价' : '监控中'

export function parseProductLink(input: string): { url: string; key: string; platform: Platform; short: boolean } {
  const raw = input.match(/https?:\/\/[^\s<>"“”]+/i)?.[0]?.replace(/[，。；！）)】]+$/u, '')
  if (!raw) throw new Error('请粘贴包含 https:// 的淘宝、天猫或京东商品链接。')
  const url = new URL(raw)
  if (url.username || url.password || (url.port && url.port !== '443')) throw new Error('链接格式不受支持，请使用商品详情页链接。')
  const host = url.hostname.toLowerCase()
  const inDomain = (domain: string) => host === domain || host.endsWith(`.${domain}`)
  const platform: Platform | null = inDomain('jd.com') || inDomain('3.cn') ? '京东' : inDomain('tmall.com') ? '天猫' : inDomain('taobao.com') || ['m.tb.cn', 'e.tb.cn'].includes(host) ? '淘宝' : null
  if (!platform) throw new Error('初版支持淘宝、天猫和京东链接，请检查网址。')
  const short = host === 'u.jd.com' || inDomain('3.cn') || ['m.tb.cn', 'e.tb.cn'].includes(host)
  if (['m.tb.cn', 'e.tb.cn'].includes(host)) return { url: url.href, key: `淘宝:short:${host}:${url.pathname}`, platform: '淘宝', short: true }
  const id = platform === '京东' ? url.pathname.match(/\/(\d+)\.html/)?.[1] ?? url.searchParams.get('sku') ?? url.searchParams.get('wareId') : url.searchParams.get('id')
  if (id && /^\d+$/.test(id)) {
    const normalized = platform === '京东' ? `https://item.jd.com/${id}.html` : `https://${platform === '天猫' ? 'detail.tmall.com' : 'item.taobao.com'}/item.htm?id=${id}`
    return { url: normalized, key: `${platform}:${id}`, platform, short: false }
  }
  if (short && url.pathname !== '/') return { url: url.href, key: `${platform}:short:${url.pathname}`, platform, short: true }
  throw new Error('未找到商品编号，请复制商品详情页链接，而不是店铺或首页。')
}

export function createProduct(input: ProductInput): Product {
  const parsed = parseProductLink(input.url)
  if (!input.name.trim()) throw new Error('请填写商品名称，或先获取商品信息。')
  if (input.target !== null && (!Number.isSafeInteger(input.target) || input.target <= 0 || input.target > 100000000)) throw new Error('目标价格需大于0且不超过100万元。')
  const r = input.resolution
  if (r && (!isResolution(r) || r.url !== parsed.url)) throw new Error('解析结果与商品链接不一致，请重新获取信息。')
  return { id: crypto.randomUUID(), key: `${parsed.key}:${input.spec.trim()}`, url: parsed.url, platform: parsed.platform, name: input.name.trim(), spec: input.spec.trim() || '默认规格', group: input.group || '心愿清单', art: 'box', price: r?.price ?? null, original: null, target: input.target, promotion: r?.promotion ?? '', active: true, status: 'unknown', demo: false, updatedAt: r?.fetchedAt ?? null, createdAt: new Date().toISOString(), history: r?.price != null ? [{ at: r.fetchedAt, price: r.price }] : [], ...(r ? { resolution: structuredClone(r) } : {}), rules: { price: true, promotion: true, shelf: true } }
}

export function applySnapshot(product: Product, next: { price: number | null; status: ProductStatus; promotion: string }, at: string): { product: Product; notices: Notice[] } {
  if (!product.active || !product.demo) return { product, notices: [] }
  const updated = { ...product, ...next, updatedAt: at, history: next.price === null ? product.history : [...product.history, { at, price: next.price }].slice(-180) }
  const notices: Notice[] = []
  const push = (kind: Notice['kind'], title: string, body: string) => notices.push({ id: crypto.randomUUID(), productId: product.id, title, body, at, read: false, kind })
  if (product.rules.price && isReached(updated) && !isReached(product)) push('price', '心动好价，已到达', `${product.name} 当前演示价 ¥${money(next.price)}，已达到目标价 ¥${money(product.target)}。`)
  if (product.rules.promotion && next.promotion && next.promotion !== product.promotion) push('promotion', '发现新的优惠活动', `${product.name}：${next.promotion}。`)
  if (product.rules.shelf && next.status !== product.status && next.status !== 'unknown') push('shelf', next.status === 'off_shelf' ? '商品已下架' : '商品恢复在售', `${product.name} 的演示状态已更新。`)
  return { product: updated, notices }
}

export function isState(value: unknown): value is State {
  if (!value || typeof value !== 'object') return false
  const s = value as State
  const validMoney = (v: unknown) => v === null || (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0)
  const validDate = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v))
  return s.version === 1 && Array.isArray(s.products) && Array.isArray(s.notices) &&
    s.products.every(p => p && typeof p.id === 'string' && typeof p.key === 'string' && typeof p.url === 'string' && ((p.demo && p.url === '') || /^https?:\/\//.test(p.url)) && typeof p.name === 'string' && typeof p.spec === 'string' && typeof p.group === 'string' && ['京东', '淘宝', '天猫'].includes(p.platform) && ['headphone', 'controller', 'coffee', 'speaker', 'watch', 'keyboard', 'box'].includes(p.art) && validMoney(p.price) && validMoney(p.original) && validMoney(p.target) && typeof p.promotion === 'string' && typeof p.active === 'boolean' && typeof p.demo === 'boolean' && ['on_sale', 'off_shelf', 'unknown'].includes(p.status) && (p.updatedAt === null || validDate(p.updatedAt)) && validDate(p.createdAt) && Array.isArray(p.history) && p.history.every(h => h && h.price !== null && validMoney(h.price) && validDate(h.at)) && p.rules && ['price', 'promotion', 'shelf'].every(k => typeof p.rules[k as keyof Product['rules']] === 'boolean')) &&
    s.products.every(p => p.resolution === undefined || isResolution(p.resolution) && p.resolution.url === p.url) &&
    s.notices.every(n => n && typeof n.id === 'string' && typeof n.productId === 'string' && typeof n.title === 'string' && typeof n.body === 'string' && validDate(n.at) && typeof n.read === 'boolean' && ['price', 'promotion', 'shelf', 'test'].includes(n.kind)) &&
    !!s.preferences && typeof s.preferences.quiet === 'boolean' && typeof s.preferences.digest === 'boolean' && [30, 60, 120, 360].includes(s.preferences.interval) && [s.preferences.start, s.preferences.end].every(t => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t))
}
