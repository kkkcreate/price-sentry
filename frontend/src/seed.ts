import type { Art, Platform, Product, State } from './domain'

export function createSeed(): State {
  const now = new Date()
  const rows: [string, string, Platform, Art, number, number, number, string, string][] = [
    ['Sony WH-1000XM5 无线降噪耳机', '黑色 · 标准版', '京东', 'headphone', 169900, 199900, 175000, '数码装备', '限时直降 ¥300'],
    ['Nintendo Switch Pro 手柄', '经典黑 · 国行版', '天猫', 'controller', 38900, 42900, 35000, '数码装备', '满 ¥399 减 ¥40'],
    ['Fellow Stagg EKG 温控手冲壶', '哑光黑 · 0.9L', '淘宝', 'coffee', 109000, 129000, 110000, '品质生活', '店铺优惠券 ¥200'],
    ['Marshall Emberton II 蓝牙音箱', '黑金色 · 便携款', '京东', 'speaker', 99900, 119900, 89900, '数码装备', '限时直降 ¥200'],
    ['Apple Watch Series 10', '银色 · 42mm · GPS', '天猫', 'watch', 249900, 269900, 239900, '心愿清单', ''],
    ['Keychron K3 机械键盘', '茶轴 · 白光 · 84键', '淘宝', 'keyboard', 46800, 49800, 45000, '数码装备', '']
  ]
  const products: Product[] = rows.map((r, i) => {
    const history = Array.from({ length: 30 }, (_, day) => {
      const at = new Date(now.getTime() - (29 - day) * 86400000).toISOString()
      const progress = day < 8 ? 0 : day < 16 ? .3 : day < 24 ? .6 : 1
      return { at, price: Math.round((r[5] - (r[5] - r[4]) * progress) / 100) * 100 }
    })
    return { id: `demo-${i}`, key: `demo-${i}`, url: '', name: r[0], spec: r[1], platform: r[2], art: r[3], price: r[4], original: r[5], target: r[6], group: r[7], promotion: r[8], active: i !== 5, status: i === 4 ? 'off_shelf' : 'on_sale', demo: true, updatedAt: now.toISOString(), createdAt: history[0].at, history, rules: { price: true, promotion: true, shelf: true } }
  })
  return { version: 1, products, notices: [
    { id: 'seed-1', productId: 'demo-0', title: 'Sony 耳机已达到目标价', body: '演示价格降至 ¥1,699，比添加时低 ¥300。', at: now.toISOString(), read: false, kind: 'price' },
    { id: 'seed-2', productId: 'demo-2', title: '手冲壶发现店铺优惠', body: '演示优惠：店铺优惠券 ¥200，适用条件以商品页为准。', at: new Date(now.getTime() - 3600000).toISOString(), read: false, kind: 'promotion' },
    { id: 'seed-3', productId: 'demo-4', title: '关注的手表已下架', body: '演示状态变化，可在详情中体验恢复上架。', at: new Date(now.getTime() - 7200000).toISOString(), read: true, kind: 'shelf' }
  ], preferences: { quiet: true, start: '22:00', end: '08:00', digest: false, interval: 60 } }
}
