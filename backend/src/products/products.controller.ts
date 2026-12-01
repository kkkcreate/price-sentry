import { BadRequestException, Body, Controller, HttpCode, HttpException, Post } from '@nestjs/common'
import { ProductResolver } from './product-resolver'

@Controller('product-resolutions')
export class ProductsController {
  private active = 0
  private requests: number[] = []
  constructor(private readonly resolver: ProductResolver) {}
  @Post()
  @HttpCode(200)
  async resolve(@Body() body: unknown) {
    const input = body as { content?: unknown; platform?: unknown } | null
    if (!input || typeof input.content !== 'string' || !input.content.trim() || input.content.length > 4000) throw new BadRequestException('分享内容不能为空，且不能超过4000个字符。')
    const platform = input.platform ?? 'auto'
    if (typeof platform !== 'string' || !['auto', 'taobao', 'jd'].includes(platform)) throw new BadRequestException('平台参数无效。')
    this.requests = this.requests.filter(time => Date.now() - time < 60000)
    if (this.requests.length >= 30 || this.active >= 4) throw new HttpException('解析请求较多，请稍后重试。', 429)
    this.requests.push(Date.now()); this.active++
    try { return await this.resolver.resolve(input.content.trim(), platform) }
    finally { this.active-- }
  }
}
