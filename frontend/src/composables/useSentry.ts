import { computed, onUnmounted, readonly, ref, shallowRef, watch } from 'vue'
import { applySnapshot, createProduct, isState, type Preferences, type Product, type ProductInput } from '../domain'
import { createSeed } from '../seed'

const storageKey = 'price-sentry:v1'

export function useSentry() {
  const storageError = shallowRef('')
  let initial = createSeed()
  let canPersist = true
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (!isState(parsed)) throw new Error('invalid')
      initial = parsed
    }
  } catch {
    canPersist = false
    storageError.value = '本机保存的数据无法读取，已进入临时演示模式；原数据未覆盖。请先导出当前清单，再检查浏览器存储。'
  }
  const state = ref(initial)
  const toast = shallowRef('')
  let toastTimer: ReturnType<typeof setTimeout> | undefined
  function notify(message: string) {
    toast.value = message
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { toast.value = '' }, 4200)
  }
  onUnmounted(() => clearTimeout(toastTimer))
  watch(state, value => {
    if (!canPersist) return
    try { localStorage.setItem(storageKey, JSON.stringify(value)) }
    catch { storageError.value = '浏览器存储空间不足，当前修改尚未保存。请导出清单备份。' }
  }, { deep: true, flush: 'sync' })
  const products = computed(() => state.value.products)
  const notices = computed(() => state.value.notices)
  const unread = computed(() => notices.value.filter(n => !n.read).length)
  function add(input: ProductInput) {
    const product = createProduct(input)
    if (products.value.some(p => p.key === product.key)) throw new Error('该商品和规格已在清单中，请直接修改现有监控。')
    state.value.products.unshift(product)
    notify('已保存商品，等待接入真实数据源。')
  }
  function toggle(id: string) {
    const p = products.value.find(p => p.id === id)
    if (p) { p.active = !p.active; notify(p.active ? '已恢复监控配置。' : '已暂停此商品。') }
  }
  function remove(id: string) {
    state.value.products = products.value.filter(p => p.id !== id)
    state.value.notices = notices.value.filter(n => n.productId !== id)
    notify('商品及相关通知记录已删除。')
  }
  function update(id: string, values: Pick<Product, 'target' | 'rules' | 'group'>) {
    const p = products.value.find(p => p.id === id)
    if (p) { Object.assign(p, values); notify('提醒规则已保存。') }
  }
  function simulate(id: string, kind: 'price' | 'promotion' | 'shelf') {
    const p = products.value.find(p => p.id === id)
    if (!p?.demo || !p.active) return notify('请先恢复示例商品，才能体验变化。')
    if (kind === 'price' && p.status !== 'on_sale') return notify('请先模拟恢复上架，再体验价格变化。')
    const result = applySnapshot(p, {
      price: kind === 'price' && p.price !== null ? Math.max(100, p.price - 10000) : p.price,
      status: kind === 'shelf' ? p.status === 'off_shelf' ? 'on_sale' : 'off_shelf' : p.status,
      promotion: kind === 'promotion' ? p.promotion === '演示专享：满 ¥300 减 ¥50' ? '演示专享：满 ¥300 减 ¥60' : '演示专享：满 ¥300 减 ¥50' : p.promotion
    }, new Date().toISOString())
    state.value.products = products.value.map(item => item.id === id ? result.product : item)
    state.value.notices.unshift(...result.notices)
    notify(result.notices.length ? '演示变化已记录，提醒已加入站内通知；未发送微信。' : '演示变化已记录，未触发新的提醒。')
  }
  function markRead(id?: string) { state.value.notices.forEach(n => { if (!id || n.id === id) n.read = true }) }
  function savePreferences(value: Preferences) { state.value.preferences = { ...value }; notify('通知偏好已保存在本机，真实微信通道尚未接入。') }
  function testNotice() {
    state.value.notices.unshift({ id: crypto.randomUUID(), productId: '', title: '站内通知测试成功', body: '这是一条本地测试消息。微信通道未接入，没有向微信发送消息。', at: new Date().toISOString(), read: false, kind: 'test' })
    notify('测试消息已加入通知中心。')
  }
  function exportData() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state.value, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url; a.download = '价哨监控清单.json'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    notify('监控清单已导出。')
  }
  return { products, notices, unread, preferences: computed(() => state.value.preferences), storageError: readonly(storageError), toast: readonly(toast), add, toggle, remove, update, simulate, markRead, savePreferences, testNotice, exportData, notify }
}
