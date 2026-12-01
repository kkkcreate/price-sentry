<script setup lang="ts">
import { computed, reactive, shallowRef } from 'vue'
import { money, statusText, timestamp, type Product } from '../domain'
import AppIcon from './AppIcon.vue'
import BaseModal from './BaseModal.vue'
import ProductImage from './ProductImage.vue'
import ResolutionPreview from './ResolutionPreview.vue'
import PriceChart from './PriceChart.vue'
const props = defineProps<{ product: Product; onRefresh: (id: string) => Promise<void> }>()
const emit = defineEmits<{ close: []; save: [id: string, values: Pick<Product, 'target' | 'rules' | 'group'>]; remove: [id: string]; simulate: [id: string, kind: 'price' | 'promotion' | 'shelf']; toggle: [id: string] }>()
const form = reactive({ target: props.product.target === null ? '' : String(props.product.target / 100), group: props.product.group, rules: { ...props.product.rules } })
const range = shallowRef(30)
const confirmDelete = shallowRef(false)
const error = shallowRef('')
const refreshing = shallowRef(false)
const refreshError = shallowRef('')
async function refresh() {
  refreshing.value = true; refreshError.value = ''
  try { await props.onRefresh(props.product.id) }
  catch (e) { refreshError.value = e instanceof Error ? e.message : '获取失败，请稍后重试。' }
  finally { refreshing.value = false }
}
const history = computed(() => props.product.history.filter(h => Date.now() - Date.parse(h.at) < range.value * 86400000))
function save() {
  const target = form.target.trim() === '' ? null : Math.round(Number(form.target) * 100)
  if (target !== null && (!Number.isSafeInteger(target) || target <= 0 || target > 100000000)) { error.value = '请输入有效目标价格。'; return }
  error.value = ''
  emit('save', props.product.id, { target, group: form.group, rules: { ...form.rules } })
}
</script>
<template>
  <BaseModal title="商品监控详情" :subtitle="product.demo ? '示例商品 · 价格与活动仅用于演示' : '真实商品 · 持续监控尚未开启'" wide @close="emit('close')">
    <div class="detail-product"><ProductImage :kind="product.art" :src="product.resolution?.imageUrl" :alt="product.name" /><div><span class="platform" :class="product.platform === '京东' ? 'jd' : 'taobao'">{{ product.platform }}</span><h3>{{ product.name }}</h3><p>{{ product.spec }} · {{ statusText(product) }}</p></div><a v-if="product.url" class="icon-button" :href="product.url" target="_blank" rel="noopener noreferrer" aria-label="打开商品原链接"><AppIcon name="external" /></a></div>
    <div v-if="!product.demo" class="detail-section"><button class="button" :disabled="refreshing" @click="refresh">{{ refreshing ? '正在获取…' : '重新获取商品信息' }}</button><p v-if="refreshError" class="form-error" role="alert">{{ refreshError }}</p></div>
    <ResolutionPreview v-if="product.resolution" :result="product.resolution" />
    <div class="detail-metrics"><div><span>{{ product.demo ? '当前演示价' : product.resolution?.priceLabel || '参考价格' }}</span><strong>¥{{ money(product.price) }}</strong></div><div><span>已记录最低参考价</span><strong>¥{{ money(product.history.length ? Math.min(...product.history.map(h => h.price)) : null) }}</strong></div><div><span>最近更新时间</span><b>{{ timestamp(product.updatedAt) }}</b></div></div>
    <section class="detail-section"><div class="section-heading"><h3>价格趋势</h3><div class="segmented"><button v-for="r in [7, 30, 90]" :key="r" :class="{ active: range === r }" @click="range = r">{{ r }}天</button></div></div><PriceChart :history="history" :target="product.target" :demo="product.demo" /></section>
    <div v-if="product.promotion" class="promotion-banner"><AppIcon name="tag" :size="18" /><div><strong>{{ product.promotion }}</strong><p>{{ product.demo ? '演示优惠' : '接口返回优惠' }} · 实际门槛与有效期以购物平台为准</p></div></div>
    <form class="detail-section form-stack" @submit.prevent="save"><h3>提醒规则</h3><div class="form-grid"><label>目标价格（元）<input v-model="form.target" type="number" min="0.01" max="1000000" step="0.01" placeholder="未设置" /></label><label>商品分组<select v-model="form.group"><option>心愿清单</option><option>数码装备</option><option>品质生活</option></select></label></div><div class="checkbox-row"><label><input v-model="form.rules.price" type="checkbox" /> 目标价提醒</label><label><input v-model="form.rules.promotion" type="checkbox" /> 优惠变化</label><label><input v-model="form.rules.shelf" type="checkbox" /> 上下架变化</label></div><p v-if="error" class="form-error">{{ error }}</p><div class="detail-actions"><button type="button" class="button" @click="emit('toggle', product.id)"><AppIcon :name="product.active ? 'pause' : 'play'" :size="16" />{{ product.active ? '暂停监控' : '恢复监控' }}</button><button type="submit" class="button primary">保存规则</button></div></form>
    <details v-if="product.demo" class="simulation"><summary>体验一次商品变化 <span>仅更新本地演示</span></summary><div><button class="button small" :disabled="!product.active" @click="emit('simulate', product.id, 'price')">模拟降价 ¥100</button><button class="button small" :disabled="!product.active" @click="emit('simulate', product.id, 'promotion')">模拟优惠变化</button><button class="button small" :disabled="!product.active" @click="emit('simulate', product.id, 'shelf')">{{ product.status === 'off_shelf' ? '模拟恢复上架' : '模拟确认下架' }}</button></div><p>仅产生站内事件，不采集电商数据、不发送微信。真实下架判断需接入证据复核。</p></details>
    <div class="delete-area"><template v-if="confirmDelete"><span>删除此商品及相关通知？</span><button class="text-button" @click="confirmDelete = false">取消</button><button class="text-button danger" @click="emit('remove', product.id)">确认删除</button></template><button v-else class="text-button danger" @click="confirmDelete = true"><AppIcon name="trash" :size="15" /> 删除监控商品</button></div>
  </BaseModal>
</template>
<style scoped>
.detail-product { display:flex; gap:18px; align-items:center; }.detail-product h3 { font-size:18px; margin:8px 0; }.detail-product p { color:var(--muted); font-size:13px; margin:0; }.detail-product>.icon-button { margin-left:auto; }.detail-metrics { display:grid; grid-template-columns:1fr 1fr 1fr; gap:16px; padding:24px 0; border-bottom:1px solid var(--border); }.detail-metrics span { display:block; color:var(--muted); font-size:12px; margin-bottom:9px; }.detail-metrics strong { font-size:26px; font-weight:650; }.detail-metrics b { font-weight:500; font-size:14px; }.detail-section { margin-top:24px; }.detail-section .section-heading { margin-bottom:20px; }.detail-section h3 { margin:0; font-size:16px; }.segmented { display:flex; background:#f3f5f8; padding:3px; border-radius:7px; }.segmented button { border:0; background:none; padding:5px 12px; font-size:12px; color:var(--muted); border-radius:5px; }.segmented .active { background:white; color:var(--blue); box-shadow:0 1px 4px #0000000d; }.promotion-banner { display:flex; gap:12px; align-items:center; background:#fffaed; color:#a47532; border-radius:10px; padding:14px 18px; margin-top:22px; font-size:14px; }.promotion-banner p { font-size:12px; margin:5px 0 0; }.detail-actions { display:flex; justify-content:flex-end; gap:10px; }.simulation { padding:16px; border:1px dashed #d6deec; background:#fafbfe; border-radius:10px; margin-top:24px; }.simulation summary { cursor:pointer; font-size:14px; }.simulation summary span { font-size:12px; color:var(--muted); margin-left:12px; }.simulation>div { display:flex; flex-wrap:wrap; gap:8px; margin-top:16px; }.simulation p { font-size:12px; color:var(--muted); line-height:1.7; }.delete-area { display:flex; justify-content:flex-end; align-items:center; gap:15px; margin-top:24px; font-size:13px; }.delete-area .text-button { display:flex; align-items:center; gap:6px; font-size:13px; }
@media(max-width:600px) { .detail-metrics { grid-template-columns:1fr 1fr; }.detail-metrics>div:last-child { grid-column:1/-1; }.detail-product h3 { font-size:16px; }.detail-metrics strong { font-size:23px; } }
</style>
