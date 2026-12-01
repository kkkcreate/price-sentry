<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { money, timestamp, type Snapshot } from '../domain'
const props = defineProps<{ history: readonly Snapshot[]; target?: number | null; compact?: boolean; demo?: boolean }>()
const hover = shallowRef<number | null>(null)
const domain = computed(() => {
  const values = props.history.map(h => h.price)
  if (props.target != null && !props.compact) values.push(props.target)
  const low = Math.min(...values), high = Math.max(...values)
  const margin = Math.max((high - low) * .25, 1000)
  return { low: low - margin, high: high + margin }
})
const y = (price: number) => 140 - (price - domain.value.low) / (domain.value.high - domain.value.low) * 110
const points = computed(() => props.history.map((h, i) => ({ x: 12 + i / Math.max(1, props.history.length - 1) * 576, y: y(h.price), ...h })))
const line = computed(() => points.value.map(p => `${p.x},${p.y}`).join(' '))
const area = computed(() => points.value.length ? `12,160 ${line.value} ${points.value.at(-1)?.x},160` : '')
const active = computed(() => hover.value === null ? null : points.value[hover.value])
</script>
<template>
  <div class="chart" :class="{ compact }">
    <div v-if="history.length < 2" class="chart-empty">采集到至少两条价格后，这里将展示趋势。</div>
    <template v-else>
      <div v-if="!compact" class="chart-legend"><span><i /> {{ active ? `${timestamp(active.at)} · ¥${money(active.price)}` : demo ? '商品价格（演示）' : '已获取的参考价' }}</span><span v-if="target != null" class="target-legend">目标价 ¥{{ money(target) }}</span></div>
      <svg viewBox="0 0 600 175" preserveAspectRatio="none" role="img" :aria-label="`价格走势，从${money(history[0].price)}元至${money(history.at(-1)!.price)}元`" @mouseleave="hover = null">
        <template v-if="!compact"><line v-for="row in [35, 75, 115, 155]" :key="row" x1="0" x2="600" :y1="row" :y2="row" stroke="#edf0f5" /><line v-if="target != null" x1="0" x2="600" :y1="y(target)" :y2="y(target)" stroke="#e4b66b" stroke-dasharray="6 5" /></template>
        <polygon :points="area" fill="#eff5ff" :opacity="compact ? 0 : 1" />
        <polyline :points="line" fill="none" stroke="#3b76ed" :stroke-width="compact ? 8 : 3" stroke-linecap="round" stroke-linejoin="round" />
        <template v-if="!compact"><circle v-for="(p, index) in points" :key="index" :cx="p.x" :cy="p.y" r="10" fill="transparent" @mouseenter="hover = index" /><circle v-if="active" :cx="active.x" :cy="active.y" r="5" fill="#2563eb" stroke="white" stroke-width="2" /></template>
      </svg>
      <div v-if="!compact" class="chart-dates"><span>{{ timestamp(history[0].at).slice(0, 5) }}</span><span>{{ timestamp(history[Math.floor(history.length / 2)].at).slice(0, 5) }}</span><span>{{ timestamp(history.at(-1)!.at).slice(0, 5) }}</span></div>
    </template>
  </div>
</template>
<style scoped>
.chart { width:100%; }.chart svg { width:100%; height:180px; display:block; }.compact { width:90px; }.compact svg { height:34px; }.chart-legend,.chart-dates { display:flex; justify-content:space-between; gap:10px; font-size:12px; color:var(--muted); }.chart-legend { margin-bottom:12px; }.chart-legend i { display:inline-block; width:7px; height:7px; border-radius:50%; background:var(--blue); margin-right:6px; }.target-legend { color:#9b713b; }.chart-empty { padding:38px 12px; color:var(--muted); font-size:14px; text-align:center; }.compact .chart-empty { padding:0; font-size:12px; }
</style>
