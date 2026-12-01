<script setup lang="ts">
import { computed } from 'vue'
import { dropAmount, isReached, money, statusText, timestamp, type Product } from '../domain'
import AppIcon from './AppIcon.vue'
import ProductArt from './ProductArt.vue'
import PriceChart from './PriceChart.vue'
const props = defineProps<{ products: readonly Product[]; allCount: number; group: string }>()
const emit = defineEmits<{ detail: [id: string]; toggle: [id: string]; add: []; clearGroup: [] }>()
const search = defineModel<string>('search', { default: '' })
const platform = defineModel<string>('platform', { default: '全部平台' })
const filter = defineModel<string>('filter', { default: 'all' })
const sort = defineModel<string>('sort', { default: 'default' })
const tabs = [{ key: 'all', label: '全部商品' }, { key: 'active', label: '监控中' }, { key: 'reached', label: '已达目标价' }, { key: 'paused', label: '已暂停' }]
const visible = computed(() => props.products.filter(p =>
  (!search.value || `${p.name} ${p.spec} ${p.platform}`.toLowerCase().includes(search.value.toLowerCase())) &&
  (platform.value === '全部平台' || p.platform === platform.value) &&
  (!props.group || p.group === props.group) &&
  (filter.value === 'all' || filter.value === 'active' && p.active || filter.value === 'reached' && isReached(p) || filter.value === 'paused' && !p.active)
).sort((a, b) => sort.value === 'price' ? (a.price ?? Infinity) - (b.price ?? Infinity) : sort.value === 'drop' ? dropAmount(b) - dropAmount(a) : 0))
</script>
<template>
  <section class="panel product-panel">
    <header class="section-heading"><div><h2>我的监控 <span class="count-pill">{{ allCount }}</span></h2><p>心动的商品，都在这里。</p></div><span class="subtle desktop-only">价格仅为演示，不代表平台实时售价</span></header>
    <div class="list-tabs"><button v-for="tab in tabs" :key="tab.key" :class="{ selected: filter === tab.key }" @click="filter = tab.key">{{ tab.label }}<span v-if="tab.key === 'all'">{{ allCount }}</span></button></div>
    <div class="list-toolbar"><label class="search-input"><AppIcon name="search" :size="18" /><input v-model="search" placeholder="搜索商品名称、规格…" aria-label="搜索商品" /></label><select v-model="platform" aria-label="筛选平台"><option>全部平台</option><option>京东</option><option>淘宝</option><option>天猫</option></select><select v-model="sort" aria-label="商品排序"><option value="default">默认排序</option><option value="price">价格从低到高</option><option value="drop">降价最多优先</option></select><button v-if="group" class="group-filter" @click="emit('clearGroup')">{{ group }} <AppIcon name="close" :size="14" /></button></div>
    <div class="table-scroll"><table class="product-table"><thead><tr><th class="product-column">商品信息</th><th>当前价格 / 目标价</th><th>近30天趋势</th><th>监控状态</th><th class="action-column">操作</th></tr></thead><tbody>
      <tr v-for="p in visible" :key="p.id" :class="{ paused: !p.active }">
        <td><div class="product-info"><button class="art-button" :aria-label="`查看${p.name}`" @click="emit('detail', p.id)"><ProductArt :kind="p.art" /></button><div class="product-copy"><button class="product-name" @click="emit('detail', p.id)">{{ p.name }}</button><p>{{ p.spec }}</p><div class="product-tags"><span class="platform" :class="p.platform === '京东' ? 'jd' : 'taobao'">{{ p.platform }}</span><span class="demo-label">{{ p.demo ? '示例' : '自添' }}</span><span v-if="p.promotion" class="promo-text"><AppIcon name="tag" :size="12" />{{ p.promotion }}</span></div></div></div></td>
        <td><div class="price-line"><strong><small v-if="p.price !== null">¥</small>{{ money(p.price) }}</strong><span v-if="dropAmount(p)" class="price-drop">↓ {{ Math.round(dropAmount(p) / p.original! * 100) }}%</span></div><span class="target-price">目标 ¥{{ money(p.target) }}</span></td>
        <td><PriceChart v-if="p.history.length > 1" :history="p.history" compact /><span v-else class="subtle">等待真实数据</span></td>
        <td><span class="status" :class="!p.active ? 'neutral' : !p.demo ? 'pending' : p.status === 'off_shelf' ? 'off' : isReached(p) ? 'reached' : 'watching'"><i />{{ statusText(p) }}</span><span class="update-time">{{ p.demo ? timestamp(p.updatedAt) : '尚未开始采集' }}</span></td>
        <td><div class="row-actions"><button class="text-button" @click="emit('detail', p.id)">详情</button><button class="icon-button" :aria-label="`${p.active ? '暂停' : '恢复'}${p.name}`" :title="p.active ? '暂停监控' : '恢复监控'" @click="emit('toggle', p.id)"><AppIcon :name="p.active ? 'pause' : 'play'" :size="16" /></button></div></td>
      </tr>
    </tbody></table></div>
    <div v-if="!visible.length" class="empty-state"><AppIcon name="search" :size="36" /><h3>{{ allCount ? '没有找到符合条件的商品' : '从第一件心动商品开始' }}</h3><p>{{ allCount ? '试试其他关键词，或清除筛选条件。' : '复制商品链接，建立你的专属监控清单。' }}</p><button v-if="allCount" class="button" @click="search = ''; platform = '全部平台'; filter = 'all'; emit('clearGroup')">清除筛选</button><button v-else class="button primary" @click="emit('add')">添加商品</button></div>
    <footer class="list-footer"><span>共 {{ allCount }} 件商品，当前显示 {{ visible.length }} 件</span><span><AppIcon name="shield" :size="14" /> 清单仅保存在当前浏览器</span></footer>
  </section>
</template>
<style scoped>
.product-panel { overflow:hidden; }.section-heading { padding:24px 24px 0; }.section-heading h2 { display:flex; align-items:center; gap:9px; }.list-tabs { display:flex; gap:28px; padding:0 24px; margin-top:20px; border-bottom:1px solid var(--border); }.list-tabs button { background:none; border:0; padding:0 0 15px; color:var(--muted); font-size:14px; border-bottom:2px solid transparent; }.list-tabs button.selected { color:var(--blue); border-color:var(--blue); font-weight:600; }.list-tabs button span { padding:1px 6px; margin-left:6px; border-radius:5px; background:#eef3fc; font-size:11px; }.list-toolbar { display:flex; flex-wrap:wrap; gap:10px; padding:20px 24px; }.search-input { flex:1; max-width:340px; }.list-toolbar select { width:auto; font-size:13px; }.group-filter { display:flex; gap:8px; align-items:center; border:0; border-radius:7px; color:var(--blue); background:var(--blue-soft); padding:8px 12px; font-size:13px; }.table-scroll { overflow:auto; }.product-table { width:100%; border-collapse:collapse; white-space:nowrap; text-align:left; }.product-table th { background:#f8fafc; font-size:12px; font-weight:500; color:#7b8494; padding:13px 20px; }.product-table td { padding:19px 20px; border-bottom:1px solid #f0f2f6; }.product-table th:first-child,.product-table td:first-child { padding-left:24px; }.product-column { width:43%; }.action-column { width:100px; }.product-info { display:flex; align-items:center; gap:16px; }.art-button { border:0; padding:0; border-radius:12px; background:none; }.product-copy { white-space:normal; min-width:220px; }.product-name { font-size:14px; font-weight:600; text-align:left; line-height:1.5; padding:0; border:0; background:none; color:var(--text); }.product-name:hover { color:var(--blue); }.product-copy p { font-size:12px; color:var(--muted); margin:5px 0 9px; }.product-tags { display:flex; gap:7px; align-items:center; flex-wrap:wrap; }.promo-text { display:flex; align-items:center; gap:3px; font-size:11px; color:#b87930; }.demo-label { font-size:10px; color:#8d96a5; }.price-line { display:flex; align-items:center; gap:8px; }.price-line strong { font-size:20px; letter-spacing:-.5px; font-family:Arial,sans-serif; }.price-line small { font-size:12px; margin-right:2px; }.price-drop { font-size:11px; color:var(--green); }.target-price { color:var(--muted); font-size:12px; display:block; margin-top:7px; }.update-time { display:block; margin-top:8px; color:#8e96a4; font-size:11px; }.row-actions { display:flex; align-items:center; gap:8px; }.row-actions .text-button { font-size:13px; }.row-actions .icon-button { color:#7c8799; }.list-footer { padding:18px 24px; display:flex; justify-content:space-between; color:#8b94a3; font-size:12px; }.list-footer span:last-child { display:flex; gap:5px; align-items:center; }.paused .product-art { opacity:.6; }
@media(max-width:700px) { .list-tabs { gap:20px; padding:0 16px; }.section-heading { padding:20px 16px 0; }.list-toolbar { padding:16px; }.search-input { flex-basis:100%; max-width:none; }.list-footer { padding:16px; }.list-footer span:last-child { display:none; }.product-table td { padding:16px; } }
</style>
