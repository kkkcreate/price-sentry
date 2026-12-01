import { BadRequestException, Injectable, UnprocessableEntityException } from '@nestjs/common'
import { DataokeProvider } from './dataoke'
import { extractUrl, productIdentity, shareTitle, shoppingUrl } from './links'
import { pageMetadata, pageRedirect } from './page-metadata'
import { PublicHttpClient } from './public-http'
import type { ProductResolution } from './product.types'

@Injectable()
export class ProductResolver {
  constructor(private readonly http: PublicHttpClient, private readonly provider: DataokeProvider) {}
  async resolve(content: string, platform: string): Promise<ProductResolution> {
    const raw = extractUrl(content)
    if (!raw) {
      if (platform === 'jd' || /京东/.test(content)) throw new UnprocessableEntityException('暂未接入京东纯口令解码，请粘贴包含链接的京东完整分享文本。')
      if (platform !== 'taobao' && !/[￥¥]|淘宝|天猫/.test(content)) throw new BadRequestException('无法识别口令平台，请选择淘宝或京东，或粘贴包含链接的完整分享文本。')
      return this.provider.resolve(content)
    }
    let current = shoppingUrl(raw)
    let identity = productIdentity(current)
    const warnings: string[] = []
    const isJd = ['item.jd.com', 'item.m.jd.com', 'm.jd.com', 'u.jd.com', '3.cn'].includes(current.hostname)
    if (!isJd && this.provider.configured) {
      try {
        const result = await this.provider.resolve(content)
        if (identity && result.externalId !== identity.externalId) throw new Error('编号不一致')
        return result
      } catch { warnings.push('授权数据接口未返回有效商品，本次改用公开链接解析。') }
    }
    let metadata: ReturnType<typeof pageMetadata> | null = null
    const seen = new Set<string>()
    for (let step = 0; step < 4; step++) {
      if (seen.has(current.href)) break
      seen.add(current.href)
      try {
        const response = await this.http.get(current)
        if (response.location && response.status >= 300 && response.status < 400) {
          const next = shoppingUrl(response.location, current.href)
          const nextIdentity = productIdentity(next)
          if (identity && nextIdentity && (identity.externalId !== nextIdentity.externalId || identity.platform !== nextIdentity.platform)) break
          identity ??= nextIdentity
          current = nextIdentity ? new URL(nextIdentity.url) : next
          continue
        }
        if (response.status !== 200) { warnings.push('平台未提供可读取的商品详情；不能据此判断下架。'); break }
        if (productIdentity(current) && identity) { metadata = pageMetadata(response.body, identity.externalId); break }
        const target = pageRedirect(response.body)
        if (!target) break
        current = shoppingUrl(target, current.href)
        identity ??= productIdentity(current)
        if (identity) current = new URL(identity.url)
      } catch { warnings.push('商品页面访问受限、超时或跳转不受支持，部分信息未能获取。'); break }
    }
    if (!identity) throw new UnprocessableEntityException('未能从分享链接还原商品。链接可能已过期或需要登录，请从商品页重新复制分享内容，或提供完整商品详情链接。')
    const title = metadata?.title ?? shareTitle(content)
    if (metadata?.blocked) warnings.push('商品详情页要求登录或安全验证，未获取价格和图片。')
    if (!metadata?.price) warnings.push('未获取可核验的人民币价格，不代表免费或已下架。')
    warnings.push('本次仅获取公开信息；商品上下架状态未知，尚未开启持续监控。')
    return { ...identity, title, titleSource: metadata?.title ? 'page' : title ? 'share' : null, imageUrl: metadata?.imageUrl ?? null, shopName: null,
      price: metadata?.price ?? null, priceLabel: metadata?.priceLabel ?? '页面参考价', promotion: '', status: 'unknown',
      source: metadata?.title || metadata?.price ? 'public-page' : 'share-link', fetchedAt: new Date().toISOString(), warnings }
  }
}
