import { describe, expect, it } from 'vitest'
import { applySnapshot, createProduct, isState, parseProductLink } from './domain'
import { createSeed } from './seed'

describe('商品链接与配置', () => {
  it('清理分享参数并归一化同一商品', () => {
    expect(parseProductLink('好物推荐 https://item.jd.com/12345.html?utm=abc。').key).toBe('京东:12345')
    expect(parseProductLink('https://item.taobao.com/item.htm?id=123&spm=abc').url).toBe('https://item.taobao.com/item.htm?id=123')
    expect(parseProductLink('https://detail.tmall.com/item.htm?id=123').platform).toBe('天猫')
  })
  it('接受分享短链但不假装完成远端解析', () => {
    expect(parseProductLink('复制 https://m.tb.cn/h.test 分享').short).toBe(true)
    expect(parseProductLink('【淘宝】https://e.tb.cn/h.test?tk=example 商品').short).toBe(true)
    expect(parseProductLink('https://u.jd.com/test').short).toBe(true)
  })
  it.each(['https://jd.com.evil.com/123.html', 'https://jd.com@127.0.0.1/1.html', 'javascript:alert(1)', 'https://www.jd.com/', 'https://item.jd.com:8080/123.html'])('拒绝非商品或异常链接 %s', url => {
    expect(() => parseProductLink(url)).toThrow()
  })
  it('新增真实链接不产生虚构价格或历史', () => {
    const p = createProduct({ url: 'https://item.jd.com/123.html', name: '测试商品', spec: '黑色', group: '心愿清单', target: 10000 })
    expect(p.price).toBeNull()
    expect(p.history).toEqual([])
    expect(p.demo).toBe(false)
    expect(p.status).toBe('unknown')
  })
  it('拒绝无效目标价格', () => {
    expect(() => createProduct({ url: 'https://item.jd.com/123.html', name: '商品', spec: '', group: '', target: NaN })).toThrow()
  })
})

describe('事件规则', () => {
  it('跨越目标价触发一次，继续低于目标价不重复触发', () => {
    const p = { ...createSeed().products[1], price: 40000, target: 35000 }
    const next = { price: 34900, status: 'on_sale' as const, promotion: p.promotion }
    const first = applySnapshot(p, next, new Date().toISOString())
    expect(first.notices.filter(n => n.kind === 'price')).toHaveLength(1)
    expect(applySnapshot(first.product, next, new Date().toISOString()).notices).toHaveLength(0)
  })
  it('未知状态不产生下架事件', () => {
    const p = createSeed().products[0]
    const r = applySnapshot(p, { price: null, status: 'unknown', promotion: p.promotion }, new Date().toISOString())
    expect(r.notices).toEqual([])
    expect(r.product.history).toEqual(p.history)
  })
  it('暂停商品和真实链接不能模拟变化', () => {
    const p = createSeed().products[0]
    for (const stopped of [{ ...p, active: false }, { ...p, demo: false }]) {
      expect(applySnapshot(stopped, { price: 1, status: 'off_shelf', promotion: '新优惠' }, new Date().toISOString())).toEqual({ product: stopped, notices: [] })
    }
  })
  it('关闭规则后不生成对应通知', () => {
    const p = { ...createSeed().products[0], rules: { price: false, shelf: false, promotion: false } }
    expect(applySnapshot(p, { price: 100, status: 'off_shelf', promotion: '新活动' }, new Date().toISOString()).notices).toEqual([])
  })
  it('下架后恢复在售产生恢复事件', () => {
    const p = createSeed().products[4]
    const r = applySnapshot(p, { price: p.price, status: 'on_sale', promotion: p.promotion }, new Date().toISOString())
    expect(r.notices.some(n => n.title === '商品恢复在售')).toBe(true)
  })
})

describe('本地存储恢复', () => {
  it('示例及真实商品可以序列化后恢复', () => {
    const state = createSeed()
    state.products.push(createProduct({ url: 'https://item.jd.com/123.html', name: '测试', spec: '', group: '', target: null }))
    expect(isState(JSON.parse(JSON.stringify(state)))).toBe(true)
  })
  it('损坏或不兼容存储不会作为正常数据读取', () => {
    expect(isState({ version: 1, products: [{}], notices: [] })).toBe(false)
    expect(isState(null)).toBe(false)
    expect(isState({ ...createSeed(), version: 2 })).toBe(false)
  })
})
