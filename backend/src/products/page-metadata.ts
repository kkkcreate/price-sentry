import { load } from 'cheerio'
import { cents, safeImage } from './links'

function cleanTitle(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim() || /验证|登录|访问受限|安全检查|captcha/i.test(value)) return null
  return value.trim().slice(0, 200)
}
export function pageMetadata(html: string, externalId: string) {
  const $ = load(html)
  const blocked = /x5secdata|rgv587_flag|_____tmd_____|验证码|访问受限/.test(html)
  const empty = { title: null as string | null, imageUrl: null as string | null, price: null as number | null, priceLabel: '页面参考价', blocked }
  if (blocked) return empty
  const nodes: Record<string, any>[] = []
  const visit = (value: any, depth = 0) => {
    if (!value || typeof value !== 'object' || depth > 6) return
    if (Array.isArray(value)) { value.forEach(v => visit(v, depth + 1)); return }
    if ([value['@type']].flat().includes('Product')) nodes.push(value)
    if (value['@graph']) visit(value['@graph'], depth + 1)
    if (value.mainEntity) visit(value.mainEntity, depth + 1)
  }
  $('script[type="application/ld+json"]').each((_, element) => { try { visit(JSON.parse($(element).text())) } catch { /* 忽略无效结构化数据。 */ } })
  // 多个商品同时出现时，仅接受明确匹配编号的商品，避免把推荐商品当作目标。
  const product = nodes.find(n => String(n.sku ?? n.productID) === externalId) ?? (nodes.length === 1 && !nodes[0].sku && !nodes[0].productID ? nodes[0] : undefined)
  const meta = (key: string) => $(`meta[property="${key}"], meta[name="${key}"]`).first().attr('content')
  const offer = product && !Array.isArray(product.offers) ? product.offers : null
  const currency = offer?.priceCurrency
  const price = currency === 'CNY' ? cents(offer.price ?? offer.lowPrice) : null
  const image = product?.image
  return {
    title: cleanTitle(product?.name) ?? cleanTitle(meta('og:title')),
    imageUrl: safeImage(Array.isArray(image) ? image[0] : typeof image === 'object' ? image?.url : image) ?? safeImage(meta('og:image')),
    price: price ?? (meta('product:price:currency') === 'CNY' ? cents(meta('product:price:amount')) : null),
    priceLabel: offer?.lowPrice !== undefined && offer?.price === undefined ? '页面参考起价' : '页面参考价', blocked,
  }
}
export function pageRedirect(html: string): string | null {
  const $ = load(html)
  const refresh = $('meta[http-equiv]').filter((_, e) => $(e).attr('http-equiv')?.toLowerCase() === 'refresh').first().attr('content')
  const target = html.match(/(?:\bvar\s+url|\blocation\.href|\bwindow\.location)\s*=\s*(['"])(https?:[^'"\r\n]+)\1/)?.[2]
    ?? refresh?.match(/url\s*=\s*['"]?([^'"]+)/i)?.[1]
    ?? $('link[rel="canonical"]').attr('href')
  // 只解码静态字符串；不执行商品页脚本。
  return target ? target.replace(/\\\//g, '/').replace(/\\u0026/gi, '&').replace(/&amp;/g, '&') : null
}
