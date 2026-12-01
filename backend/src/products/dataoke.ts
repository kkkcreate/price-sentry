import { Injectable, ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common'
import { createHash, randomInt } from 'node:crypto'
import { PublicHttpClient } from './public-http'
import { cents, productIdentity, safeImage, shoppingUrl } from './links'
import type { ProductResolution } from './product.types'

export function dataokeSignature(appKey: string, secret: string, timer: string, nonce: string) {
  return createHash('md5').update(`appKey=${appKey}&timer=${timer}&nonce=${nonce}&key=${secret}`).digest('hex').toUpperCase()
}
@Injectable()
export class DataokeProvider {
  constructor(private readonly http: PublicHttpClient) {}
  get configured() { return Boolean(process.env.DATAOKE_APP_KEY && process.env.DATAOKE_APP_SECRET) }
  async resolve(content: string): Promise<ProductResolution> {
    if (!this.configured) throw new ServiceUnavailableException('纯淘口令解析需要配置商品数据接口账号；也可以粘贴包含商品链接的完整分享文本。')
    const appKey = process.env.DATAOKE_APP_KEY!
    const timer = String(Date.now()), nonce = String(randomInt(100000, 1000000))
    const url = new URL('https://openapi.dataoke.com/api/tb-service/parse-content')
    url.search = new URLSearchParams({ appKey, timer, nonce, signRan: dataokeSignature(appKey, process.env.DATAOKE_APP_SECRET!, timer, nonce), version: 'v1.0.0', content }).toString()
    if (process.env.DATAOKE_PID) url.searchParams.set('pid', process.env.DATAOKE_PID)
    let payload: any
    try {
      const response = await this.http.get(url)
      if (response.status !== 200) throw new Error()
      payload = JSON.parse(response.body)
    } catch { throw new ServiceUnavailableException('商品数据服务暂时不可用，请稍后重试。') }
    if (payload?.code !== 0 || !payload.data) throw new UnprocessableEntityException('数据接口未返回商品，请检查口令有效性、应用权限和淘宝联盟授权。')
    const data = payload.data
    if (data.dataType && data.dataType !== 'goods') throw new UnprocessableEntityException('这条口令指向活动会场，请复制具体商品的分享内容。')
    const id = String(data.goodsId ?? data.itemId ?? '')
    if (!/^\d{1,30}$/.test(id)) throw new UnprocessableEntityException('数据接口未返回可识别的商品编号。')
    let identity = productIdentity(new URL(`https://item.taobao.com/item.htm?id=${id}`))!
    try {
      const candidate = productIdentity(shoppingUrl(data.itemLink ?? data.originUrl))
      if (candidate && candidate.platform !== '京东' && candidate.externalId === id) identity = candidate
    } catch { /* 使用已验证的商品编号生成详情链接。 */ }
    let info = data.originInfo ?? {}
    if (typeof info === 'string') { try { info = JSON.parse(info) } catch { info = {} } }
    const title = typeof info?.title === 'string' ? info.title : typeof data.itemName === 'string' ? data.itemName : null
    const amount = cents(info?.amount), threshold = cents(info?.startFee)
    const promotion = info?.status === 0 && amount ? `接口返回优惠券 ¥${amount / 100}${threshold ? `，满 ¥${threshold / 100} 可用` : ''}${typeof info.endTime === 'string' ? `，截止 ${info.endTime.slice(0, 30)}` : ''}；以平台领取结果为准` : ''
    return { ...identity, title: title?.slice(0, 200) ?? null, titleSource: title ? 'provider' : null, imageUrl: safeImage(info?.image ?? data.mainPic), shopName: typeof info?.shopName === 'string' ? info.shopName.slice(0, 100) : null,
      price: cents(info?.price), priceLabel: '数据接口参考价', promotion, status: 'unknown', source: 'dataoke', fetchedAt: new Date().toISOString(),
      warnings: ['价格仅为接口返回的参考价，未确认规格、个人补贴和最终到手价。', '接口中的券状态不代表商品上下架状态；尚未开启持续监控。'] }
  }
}
