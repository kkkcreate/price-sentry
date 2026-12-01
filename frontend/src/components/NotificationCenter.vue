<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { timestamp, type Notice } from '../domain'
import AppIcon from './AppIcon.vue'
const props = defineProps<{ notices: readonly Notice[] }>()
const emit = defineEmits<{ read: [id?: string]; detail: [id: string]; settings: [] }>()
const onlyUnread = shallowRef(false)
const visible = computed(() => props.notices.filter(n => !onlyUnread.value || !n.read))
</script>
<template>
  <section class="panel notice-panel"><header class="section-heading"><div><h2>通知中心</h2><p>每一次价格与商品变化，都有迹可循。</p></div><button class="button small" @click="emit('read')"><AppIcon name="check" :size="16" /> 全部已读</button></header><div class="notice-tools"><label><input v-model="onlyUnread" type="checkbox" /> 只看未读消息</label><button class="text-button" @click="emit('settings')">通知设置</button></div>
    <article v-for="n in visible" :key="n.id" class="notice-item" :class="{ unread: !n.read }"><div class="event-icon" :class="n.kind"><AppIcon :name="n.kind === 'price' ? 'down' : n.kind === 'promotion' ? 'tag' : n.kind === 'shelf' ? 'box' : 'bell'" /></div><div class="notice-content"><div class="notice-title"><h3>{{ n.title }}</h3><span v-if="!n.read" class="unread-dot" /></div><p>{{ n.body }}</p><div class="notice-meta"><span>{{ timestamp(n.at) }}</span><span>本地演示 · 仅站内</span></div><div class="notice-actions"><button v-if="n.productId" class="text-button" @click="emit('read', n.id); emit('detail', n.productId)">查看商品</button><button v-if="!n.read" class="text-button muted" @click="emit('read', n.id)">标为已读</button></div></div></article>
    <div v-if="!visible.length" class="empty-state"><AppIcon name="bell" :size="38" /><h3>{{ onlyUnread ? '没有未读消息' : '暂时没有通知' }}</h3><p>商品变化触发提醒后，会出现在这里。</p></div>
  </section>
</template>
<style scoped>
.notice-panel { padding:26px; }.notice-tools { display:flex; justify-content:space-between; align-items:center; padding:22px 0; border-bottom:1px solid var(--border); font-size:14px; }.notice-tools label { display:flex; align-items:center; gap:8px; }.notice-item { display:flex; gap:17px; padding:24px 14px; border-bottom:1px solid var(--border); }.notice-item.unread { background:#fbfcff; }.event-icon { width:43px; height:43px; border-radius:12px; display:grid; place-items:center; color:var(--blue); background:var(--blue-soft); flex-shrink:0; }.event-icon.price { color:var(--green); background:#eaf8f2; }.event-icon.promotion { color:#b18438; background:#fff7e8; }.event-icon.shelf { color:#8b6bb9; background:#f2edf8; }.notice-content { flex:1; }.notice-title { display:flex; align-items:center; gap:10px; }.notice-title h3 { font-size:15px; margin:0; }.notice-content p { color:#6c778b; font-size:14px; line-height:1.8; margin:9px 0; }.notice-meta { display:flex; flex-wrap:wrap; gap:14px; font-size:12px; color:#9ba3b0; }.notice-actions { display:flex; gap:20px; margin-top:13px; }.notice-actions button { font-size:13px; }.unread-dot { width:6px; height:6px; border-radius:50%; background:var(--blue); }
</style>
