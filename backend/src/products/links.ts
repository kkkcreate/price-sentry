import { BadRequestException } from '@nestjs/common'
import type { Platform } from './product.types'

const hosts = new Set(['e.tb.cn', 'm.tb.cn', 'item.taobao.com', 'h5.m.taobao.com', 's.click.taobao.com', 'uland.taobao.com', 'detail.tmall.com', 'detail.m.tmall.com', 'item.jd.com', 'item.m.jd.com', 'm.jd.com', 'u.jd.com', '3.cn'])
export function shoppingUrl(input: string, base?: string): URL {
  let url: URL
  try { url = new URL(input, base) } catch { throw new BadRequestException('商品链接格式无效。') }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port || !hosts.has(url.hostname)) {
    throw new BadRequestException('仅支持淘宝、天猫和京东的商品及分享链接，请复制购物 App 中的完整分享文本。')
  }
  url.protocol = 'https:'
  url.hash = ''
  return url
}
export function extractUrl(content: string): string | null {
  return content.match(/https?:\/\/[^\s<>"“”]+/i)?.[0]?.replace(/[，。；！）)】]+$/u, '') ?? null
}
export function productIdentity(url: URL): { platform: Platform; externalId: string; url: string } | null {
  const host = url.hostname
  const jd = ['item.jd.com', 'item.m.jd.com', 'm.jd.com'].includes(host)
  const taobao = ['item.taobao.com', 'h5.m.taobao.com', 'detail.tmall.com', 'detail.m.tmall.com'].includes(host)
  if (!jd && !taobao) return null
  const id = jd ? url.pathname.match(/\/(\d+)\.html/)?.[1] ?? url.searchParams.get('sku') ?? url.searchParams.get('wareId') : url.searchParams.get('id')
  if (!id || !/^\d{1,30}$/.test(id)) return null
  const platform: Platform = jd ? '京东' : host.includes('tmall') ? '天猫' : '淘宝'
  return { platform, externalId: id, url: jd ? `https://item.jd.com/${id}.html` : `https://${platform === '天猫' ? 'detail.tmall.com' : 'item.taobao.com'}/item.htm?id=${id}` }
}
export function shareTitle(content: string): string | null {
  const value = content.replace(/https?:\/\/\S+/gi, ' ').replace(/【(?:淘宝|京东|天猫)】/g, '')
    .replace(/[￥¥$][^￥¥$\r\n]{1,60}[￥¥$]/g, ' ').replace(/\b[A-Z]{2}\d{3}\b/g, '')
    .split(/点击链接|复制这条|复制打开|打开淘宝|打开京东|来淘宝|去京东/)[0].trim()
  return /[\u4e00-\u9fff]{2}/.test(value) ? value.slice(0, 200) : null
}
export function safeImage(input: unknown): string | null {
  if (typeof input !== 'string') return null
  try {
    const url = new URL(input.startsWith('//') ? `https:${input}` : input)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) return null
    if (!['alicdn.com', '360buyimg.com', 'jd.com'].some(d => url.hostname === d || url.hostname.endsWith(`.${d}`))) return null
    url.protocol = 'https:'
    return url.href
  } catch { return null }
}
export function cents(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null
  if (!/^\d+(?:\.\d{1,2})?$/.test(String(value))) return null
  const amount = Math.round(Number(value) * 100)
  return Number.isSafeInteger(amount) && amount > 0 && amount <= 100000000 ? amount : null
}
