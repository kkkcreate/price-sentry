import { Injectable } from '@nestjs/common'
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { request } from 'node:https'

export interface PageResponse { status: number; location?: string; body: string }
export function publicAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number)
    return !(a === 0 || a === 10 || a === 127 || a >= 224 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && [0, 168].includes(b) || a === 100 && b >= 64 && b <= 127 || a === 198 && [18, 19, 51].includes(b) || a === 203 && b === 0)
  }
  // 仅接受全球单播地址，排除映射地址、隧道与文档网段。
  return isIP(address) === 6 && /^[23]/i.test(address) && !/^(2001:|2002:)/i.test(address)
}

@Injectable()
export class PublicHttpClient {
  async get(url: URL): Promise<PageResponse> {
    if (url.protocol !== 'https:' || url.username || url.password || url.port) throw new Error('不支持的请求地址')
    const addresses = await Promise.race([
      lookup(url.hostname, { all: true }),
      new Promise<never>((_, reject) => { const timer = setTimeout(() => reject(new Error('域名解析超时')), 4000); timer.unref() }),
    ])
    if (!addresses.length || addresses.some(a => !publicAddress(a.address))) throw new Error('目标地址不可访问')
    const address = addresses.find(a => a.family === 4) ?? addresses[0]
    return new Promise((resolve, reject) => {
      // 将已校验的地址绑定到本次连接，重定向由上层逐次校验。
      const req = request(url, {
        agent: false,
        family: address.family,
        lookup: (_host, _options, callback) => callback(null, address.address, address.family),
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceSentry/0.2)', Accept: 'text/html,application/json', 'Accept-Encoding': 'identity' },
      }, res => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400) {
          res.resume(); resolve({ status: res.statusCode, location: res.headers.location, body: '' }); return
        }
        const chunks: Buffer[] = []
        let size = 0
        res.on('data', (chunk: Buffer) => {
          size += chunk.length
          if (size > 1024 * 1024) { req.destroy(new Error('页面内容超过限制')); return }
          chunks.push(chunk)
        })
        res.on('end', () => resolve({ status: res.statusCode ?? 502, body: Buffer.concat(chunks).toString('utf8') }))
        res.on('error', reject)
      })
      const timer = setTimeout(() => req.destroy(new Error('获取页面超时')), 8000)
      req.on('close', () => clearTimeout(timer))
      req.on('error', reject)
      req.end()
    })
  }
}
