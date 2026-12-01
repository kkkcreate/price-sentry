require('reflect-metadata')
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { shoppingUrl, productIdentity, cents, shareTitle, safeImage } = require('../dist/products/links')
const { publicAddress } = require('../dist/products/public-http')
const { pageMetadata } = require('../dist/products/page-metadata')
const { ProductResolver } = require('../dist/products/product-resolver')
const { DataokeProvider, dataokeSignature } = require('../dist/products/dataoke')
const { ProductsController } = require('../dist/products/products.controller')
const noProvider = { configured: false, resolve: async () => { throw Object.assign(new Error('需要配置接口账号'), { status: 503 }) } }

test('链接校验拒绝伪装域名、内网、非标准端口及认证信息', () => {
  for (const url of ['http://127.0.0.1', 'https://item.jd.com.evil.test/1.html', 'https://item.jd.com@localhost/1.html', 'https://item.jd.com:8080/1.html', 'file:///etc/passwd']) assert.throws(() => shoppingUrl(url))
  assert.equal(productIdentity(shoppingUrl('https://item.jd.com/123.html?tracking=test')).url, 'https://item.jd.com/123.html')
})
test('网络连接拒绝内网、保留及映射地址', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '198.18.0.1', '::1', '::ffff:127.0.0.1', 'fc00::1', '2001:db8::1']) assert.equal(publicAddress(ip), false, ip)
  assert.equal(publicAddress('8.8.8.8'), true)
  assert.equal(publicAddress('2400:3200::1'), true)
})
test('金额严格转换为分，图片只接受购物平台图片地址', () => {
  assert.equal(cents('29.90'), 2990)
  for (const value of [null, '', '0', -1, 'NaN', '1.999', '29元', Infinity]) assert.equal(cents(value), null)
  assert.equal(safeImage('//img.alicdn.com/test.jpg'), 'https://img.alicdn.com/test.jpg')
  assert.equal(safeImage('https://evil.test/test.jpg'), null)
})
test('静态短链可还原商品，验证页不产生价格或下架状态', async () => {
  const seen = []
  const resolver = new ProductResolver({ get: async url => {
    seen.push(url.href)
    return { status: 200, body: url.hostname === 'e.tb.cn' ? "var url = 'https://item.taobao.com/item.htm?id=12345&tracking=example';" : '<!--rgv587_flag:sm--><title>登录验证</title>' }
  } }, noProvider)
  const result = await resolver.resolve('【淘宝】https://e.tb.cn/h.example?tk=example MF168 测试连帽卫衣', 'auto')
  assert.equal(result.url, 'https://item.taobao.com/item.htm?id=12345')
  assert.equal(result.title, '测试连帽卫衣')
  assert.equal(result.titleSource, 'share')
  assert.equal(result.price, null)
  assert.equal(result.status, 'unknown')
  assert.equal(result.imageUrl, null)
  assert.equal(seen.length, 2)
  assert.equal(seen[1], result.url)
})
test('京东302短链接与公开结构化信息可读取，不推断在售状态', async () => {
  const html = '<script type="application/ld+json">'+JSON.stringify({ '@type': 'Product', sku: '67890', name: '测试耳机', image: 'https://img10.360buyimg.com/test.jpg', offers: { price: '199.90', priceCurrency: 'CNY', availability: 'https://schema.org/InStock' } })+'</script>'
  const resolver = new ProductResolver({ get: async url => url.hostname === 'u.jd.com' ? { status: 302, location: 'https://item.jd.com/67890.html', body: '' } : { status: 200, body: html } }, noProvider)
  const result = await resolver.resolve('https://u.jd.com/example', 'auto')
  assert.equal(result.platform, '京东')
  assert.equal(result.price, 19990)
  assert.equal(result.titleSource, 'page')
  assert.equal(result.source, 'public-page')
  assert.equal(result.status, 'unknown')
})
test('拒绝向内网跟随重定向，短链循环有限退出', async () => {
  let calls = 0
  const resolver = new ProductResolver({ get: async () => { calls++; return { status: 302, location: 'http://127.0.0.1/secret' } } }, noProvider)
  await assert.rejects(() => resolver.resolve('https://u.jd.com/example', 'auto'), /未能/)
  assert.equal(calls, 1)
  const loop = new ProductResolver({ get: async () => ({ status: 302, location: 'https://u.jd.com/example' }) }, noProvider)
  await assert.rejects(() => loop.resolve('https://u.jd.com/example', 'auto'), /未能/)
})
test('网络错误保留直链身份且未知价格，过期短链不伪造商品', async () => {
  const resolver = new ProductResolver({ get: async () => { throw new Error('timeout') } }, noProvider)
  const result = await resolver.resolve('https://item.jd.com/123.html', 'auto')
  assert.equal(result.price, null)
  assert.equal(result.status, 'unknown')
  await assert.rejects(() => resolver.resolve('https://u.jd.com/expired', 'auto'), /未能/)
})
test('没有账号不假装解码口令；京东纯口令明确不支持', async () => {
  const resolver = new ProductResolver({ get: async () => assert.fail('不应请求网页') }, noProvider)
  await assert.rejects(() => resolver.resolve('￥example￥', 'taobao'), /配置/)
  await assert.rejects(() => resolver.resolve('example', 'jd'), /京东纯口令/)
  await assert.rejects(() => resolver.resolve('example', 'auto'), /无法识别/)
})
test('数据接口失败可以退回公开详情解析', async () => {
  const resolver = new ProductResolver({ get: async () => ({ status: 200, body: '<meta property="og:title" content="测试商品">' }) }, { configured: true, resolve: async () => { throw new Error('provider failed') } })
  const result = await resolver.resolve('https://item.taobao.com/item.htm?id=123', 'auto')
  assert.equal(result.title, '测试商品')
  assert.ok(result.warnings.some(w => w.includes('授权数据接口')))
})
test('多商品结构化数据不随意取第一个，外币价格不当作人民币', () => {
  const data = [{ '@type': 'Product', sku: '1', name: '推荐商品' }, { '@type': 'Product', sku: '2', name: '另一个商品' }]
  assert.equal(pageMetadata(`<script type="application/ld+json">${JSON.stringify(data)}</script>`, '3').title, null)
  assert.equal(pageMetadata('<script type="application/ld+json">{"@type":"Product","name":"测试","offers":{"price":"10","priceCurrency":"USD"}}</script>', '1').price, null)
  assert.equal(pageMetadata('<script type="application/ld+json">broken</script>', '1').price, null)
})
test('分享标题清除链接与平台标记，纯编号不是商品名', () => {
  assert.equal(shareTitle('【京东】https://u.jd.com/test 测试耳机'), '测试耳机')
  assert.equal(shareTitle('https://item.jd.com/123.html'), null)
})
test('大淘客签名符合文档算法，模拟回包中券失效不能判定下架', async () => {
  const { createHash } = require('node:crypto')
  assert.equal(dataokeSignature('test', 'secret', '100', '123456'), createHash('md5').update('appKey=test&timer=100&nonce=123456&key=secret').digest('hex').toUpperCase())
  const oldKey = process.env.DATAOKE_APP_KEY, oldSecret = process.env.DATAOKE_APP_SECRET
  process.env.DATAOKE_APP_KEY = 'fixture-key'; process.env.DATAOKE_APP_SECRET = 'fixture-secret'
  try {
    const provider = new DataokeProvider({ get: async url => {
      assert.equal(url.origin, 'https://openapi.dataoke.com')
      assert.ok(url.searchParams.has('signRan'))
      return { status: 200, body: JSON.stringify({ code: 0, data: { goodsId: '123', originInfo: { title: '测试商品', price: 29.9, amount: 5, status: 1 } } }) }
    } })
    const result = await provider.resolve('￥test￥')
    assert.equal(result.price, 2990)
    assert.equal(result.promotion, '')
    assert.equal(result.status, 'unknown')
  } finally {
    if (oldKey === undefined) delete process.env.DATAOKE_APP_KEY; else process.env.DATAOKE_APP_KEY = oldKey
    if (oldSecret === undefined) delete process.env.DATAOKE_APP_SECRET; else process.env.DATAOKE_APP_SECRET = oldSecret
  }
})
test('解析接口按进程限流，避免无界调用上游', async () => {
  const controller = new ProductsController({ resolve: async () => ({}) })
  for (let i = 0; i < 30; i++) await controller.resolve({ content: 'test' })
  await assert.rejects(() => controller.resolve({ content: 'test' }), error => error.getStatus() === 429)
})
