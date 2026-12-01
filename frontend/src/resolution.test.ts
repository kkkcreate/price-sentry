import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRenderer, defineComponent, h } from 'vue'
import { createProduct, isState } from './domain'
import { createSeed } from './seed'
import { isResolution, resolveProduct, type ProductResolution } from './resolution'
import { useProductResolution } from './composables/useProductResolution'

const fixture: ProductResolution = { platform: '淘宝', externalId: '123', url: 'https://item.taobao.com/item.htm?id=123', title: '测试商品', titleSource: 'share', imageUrl: null, shopName: null, price: null, priceLabel: '页面参考价', promotion: '', status: 'unknown', source: 'share-link', fetchedAt: '2026-12-01T00:00:00Z', warnings: ['尚未获取价格'] }
afterEach(() => { vi.unstubAllGlobals() })

describe('真实解析结果保存', () => {
  it('解析到身份但没有价格时，不生成虚构价格历史', () => {
    const product = createProduct({ url: fixture.url, name: fixture.title!, spec: '', group: '', target: null, resolution: fixture })
    expect(product.price).toBeNull()
    expect(product.history).toEqual([])
    expect(product.status).toBe('unknown')
    expect(product.resolution?.titleSource).toBe('share')
  })
  it('一次真实价格只形成一个采样点，刷新浏览器仍保留来源', () => {
    const product = createProduct({ url: fixture.url, name: '测试商品', spec: '', group: '', target: null, resolution: { ...fixture, price: 2990, source: 'public-page' } })
    expect(product.history).toEqual([{ at: fixture.fetchedAt, price: 2990 }])
    const state = createSeed(); state.products.push(product)
    expect(isState(JSON.parse(JSON.stringify(state)))).toBe(true)
    expect(product.demo).toBe(false)
  })
  it('修改链接后拒绝保存其他商品的旧解析结果', () => {
    expect(() => createProduct({ url: 'https://item.jd.com/999.html', name: '商品', spec: '', group: '', target: null, resolution: fixture })).toThrow(/不一致/)
  })
  it('拒绝损坏的价格、图片地址及商品身份', () => {
    expect(isResolution({ ...fixture, price: -1 })).toBe(false)
    expect(isResolution({ ...fixture, imageUrl: 'javascript:alert(1)' })).toBe(false)
    expect(isResolution({ ...fixture, externalId: '999' })).toBe(false)
    const state = createSeed()
    state.products[0].resolution = { ...fixture, price: -1 }
    expect(isState(state)).toBe(false)
  })
})
describe('后端通信', () => {
  it('保留后端缺少接口账号的可操作错误', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ message: '纯淘口令需要配置接口账号' }), { status: 503 })))
    await expect(resolveProduct('口令', 'taobao', new AbortController().signal)).rejects.toThrow(/接口账号/)
  })
  it('后端未启动或代理错误时给出提示', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await expect(resolveProduct('test', 'auto', new AbortController().signal)).rejects.toThrow(/后端已启动/)
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>Vite fallback</html>')))
    await expect(resolveProduct('test', 'auto', new AbortController().signal)).rejects.toThrow(/代理/)
  })
  it('返回格式损坏时阻止添加', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ...fixture, price: '29.9' }))))
    await expect(resolveProduct('test', 'auto', new AbortController().signal)).rejects.toThrow(/格式不完整/)
  })
})

function mountResolver() {
  // 用最小渲染宿主验证生命周期，无需浏览器或外部网页。
  const renderer = createRenderer<object, object>({
    patchProp() {}, insert() {}, remove() {}, createElement: () => ({}), createText: () => ({}), createComment: () => ({}),
    setText() {}, setElementText() {}, parentNode: () => null, nextSibling: () => null,
  })
  let state!: ReturnType<typeof useProductResolution>
  const app = renderer.createApp(defineComponent({ setup() { state = useProductResolution(); return () => h('div') } }))
  app.mount({})
  return { state, app }
}
describe('异步请求生命周期', () => {
  it('输入变化使旧请求失效，即使旧请求迟到也不覆盖新结果', async () => {
    let complete!: (response: Response) => void
    const fetcher = vi.fn().mockImplementationOnce(() => new Promise<Response>(resolve => { complete = resolve }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ...fixture, title: '新商品标题' })))
    vi.stubGlobal('fetch', fetcher)
    const { state, app } = mountResolver()
    try {
      const first = state.resolve('旧分享', 'auto')
      state.reset()
      await state.resolve('新分享', 'auto')
      complete(new Response(JSON.stringify(fixture)))
      expect(await first).toBeNull()
      expect(state.result.value?.title).toBe('新商品标题')
      expect(state.loading.value).toBe(false)
    } finally { app.unmount() }
  })
  it('关闭弹窗终止请求且不写入结果', async () => {
    let signal!: AbortSignal
    vi.stubGlobal('fetch', vi.fn((_url, options) => {
      signal = options.signal
      return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('abort'))))
    }))
    const { state, app } = mountResolver()
    const pending = state.resolve('分享', 'auto')
    app.unmount()
    expect(signal.aborted).toBe(true)
    expect(await pending).toBeNull()
    expect(state.result.value).toBeNull()
  })
})
