const { before, after, test } = require('node:test')
const assert = require('node:assert/strict')
const { createApp } = require('../dist/app.js')

let app
let url
before(async () => {
  app = await createApp(true)
  await app.listen(0, '127.0.0.1')
  url = await app.getUrl()
})
after(async () => { await app?.close() })

test('健康检查真实返回服务状态', async () => {
  const response = await fetch(`${url}/api/health`)
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.status, 'ok')
  assert.equal(body.service, 'price-sentry-backend')
  assert.ok(Number.isFinite(Date.parse(body.timestamp)))
})

test('能力接口不将未实现的业务标记为可用', async () => {
  const response = await fetch(`${url}/api/capabilities`)
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.stage, 'share-resolution')
  assert.deepEqual(body.features, {
    database: false,
    productMonitoring: false,
    scheduledJobs: false,
    wechatNotifications: false,
    authentication: false,
    shareLinkParsing: true,
    taobaoProviderConfigured: Boolean(process.env.DATAOKE_APP_KEY && process.env.DATAOKE_APP_SECRET),
    jdCommandParsing: false,
  })
})

test('解析接口拒绝空请求、超长内容和未知平台', async () => {
  for (const input of [{}, { content: 'a'.repeat(4001) }, { content: '测试', platform: 'invalid' }]) {
    const response = await fetch(`${url}/api/product-resolutions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })
    assert.equal(response.status, 400)
  }
})

test('京东纯口令明确说明能力限制', async () => {
  const response = await fetch(`${url}/api/product-resolutions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: '京东口令测试', platform: 'jd' }) })
  assert.equal(response.status, 422)
  assert.match((await response.json()).message, /包含链接/)
})

test('解析接口拒绝任意外站，服务仍可用', async () => {
  const response = await fetch(`${url}/api/product-resolutions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: 'http://127.0.0.1/secret' }) })
  assert.equal(response.status, 400)
  assert.equal((await fetch(`${url}/api/health`)).status, 200)
})

test('未实现的商品接口返回404', async () => {
  const response = await fetch(`${url}/api/watch-items`)
  assert.equal(response.status, 404)
})
