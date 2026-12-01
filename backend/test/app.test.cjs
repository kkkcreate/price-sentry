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
  assert.equal(body.stage, 'scaffold')
  assert.deepEqual(body.features, {
    database: false,
    productMonitoring: false,
    scheduledJobs: false,
    wechatNotifications: false,
    authentication: false,
  })
})

test('未实现的商品接口返回404', async () => {
  const response = await fetch(`${url}/api/watch-items`)
  assert.equal(response.status, 404)
})
