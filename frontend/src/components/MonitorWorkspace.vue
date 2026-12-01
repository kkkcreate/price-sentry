<script setup lang="ts">
import { computed, provide, shallowRef } from 'vue'
import { useSentry } from '../composables/useSentry'
import { dropAmount, isReached, money } from '../domain'
import AppIcon from './AppIcon.vue'
import ProductList from './ProductList.vue'
import AddProductModal from './AddProductModal.vue'
import ProductDetail from './ProductDetail.vue'
import NotificationCenter from './NotificationCenter.vue'
import NotificationSettings from './NotificationSettings.vue'
import BaseModal from './BaseModal.vue'

const store = useSentry()
const { products, notices, unread, preferences, storageError, toast } = store
provide('sentry-toast', toast)
const page = shallowRef('overview')
const group = shallowRef('')
const search = shallowRef('')
const platform = shallowRef('全部平台')
const filter = shallowRef('all')
const sort = shallowRef('default')
const adding = shallowRef(false)
const selectedId = shallowRef<string | null>(null)
const help = shallowRef(false)
const mobileMenu = shallowRef(false)
const selected = computed(() => products.value.find(p => p.id === selectedId.value))
const activeCount = computed(() => products.value.filter(p => p.active).length)
const dropCount = computed(() => products.value.filter(p => p.active && p.status === 'on_sale' && dropAmount(p) > 0).length)
const targetCount = computed(() => products.value.filter(p => p.active && isReached(p)).length)
const promotionCount = computed(() => products.value.filter(p => p.active && p.status === 'on_sale' && p.promotion).length)
const potential = computed(() => products.value.filter(p => p.active && p.status === 'on_sale').reduce((n, p) => n + dropAmount(p), 0))
const groups = computed(() => ['心愿清单', '数码装备', '品质生活'].map(name => ({ name, count: products.value.filter(p => p.group === name).length })))
const navigation = [{ id: 'overview', label: '监控概览', icon: 'dashboard' }, { id: 'products', label: '全部商品', icon: 'bag' }, { id: 'notifications', label: '通知中心', icon: 'bell' }, { id: 'settings', label: '通知设置', icon: 'settings' }]
const pageTitle = computed(() => navigation.find(n => n.id === page.value)?.label ?? '监控概览')
const date = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long', timeZone: 'Asia/Shanghai' }).format(new Date())
function navigate(id: string) { page.value = id; group.value = ''; mobileMenu.value = false; if (id === 'products') { filter.value = 'all'; search.value = ''; platform.value = '全部平台' } }
function selectGroup(name: string) { navigate('products'); group.value = name }
function remove(id: string) { store.remove(id); selectedId.value = null }
function showFiltered(kind: string) { navigate('products'); filter.value = kind }
</script>
<template>
  <div class="app-shell">
    <button v-if="mobileMenu" class="sidebar-scrim" aria-label="关闭导航" @click="mobileMenu = false" />
    <aside class="sidebar" :class="{ open: mobileMenu }"><a href="#" class="brand" @click.prevent="navigate('overview')"><span class="brand-symbol"><AppIcon name="chart" :size="25" /></span><div><strong>价哨<span>Price Sentry</span></strong><small>好价格，不错过</small></div></a><div class="workspace-label">个人工作台 <span>LOCAL</span></div><nav class="main-nav" aria-label="主要导航"><button v-for="item in navigation" :key="item.id" :class="{ active: page === item.id && !group }" @click="navigate(item.id)"><AppIcon :name="item.icon" :size="19" />{{ item.label }}<span v-if="item.id === 'notifications' && unread" class="nav-badge">{{ unread }}</span></button></nav><div class="group-heading">我的分组<span>{{ groups.length }}</span></div><nav class="group-nav" aria-label="商品分组"><button v-for="(g, i) in groups" :key="g.name" :class="{ active: group === g.name }" @click="selectGroup(g.name)"><i :class="`group-color-${i}`" />{{ g.name }}<span>{{ g.count }}</span></button></nav><div class="sidebar-bottom"><div class="local-card"><span class="local-icon"><AppIcon name="shield" :size="20" /></span><strong>你的专属好价哨兵</strong><p>收藏心动，耐心等好价。<br />从一件商品开始。</p><button @click="adding = true">添加心动商品 <AppIcon name="plus" :size="15" /></button></div><button class="help-button" @click="help = true"><AppIcon name="help" :size="18" /> 使用帮助 <span>v0.1</span></button><div class="profile"><span class="avatar">我</span><div><strong>我的工作空间</strong><small>本地体验版</small></div><AppIcon name="chevrondown" :size="15" /></div></div></aside>
    <div class="main-shell"><header class="topbar"><div class="breadcrumb"><button class="icon-button mobile-menu" aria-label="打开导航" @click="mobileMenu = true"><AppIcon name="menu" /></button><span>工作台</span><AppIcon name="chevron" :size="12" /><strong>{{ group || pageTitle }}</strong></div><div class="topbar-right"><span class="version-badge">初版预览</span><button class="notification-button icon-button" aria-label="打开通知中心" @click="navigate('notifications')"><AppIcon name="bell" /><i v-if="unread" /></button><span class="top-avatar">我</span></div></header>
      <main class="workspace"><header class="page-heading"><div><div class="eyebrow">YOUR PERSONAL PRICE WATCH</div><h1>{{ page === 'overview' ? '好价格，值得等一等。' : group || pageTitle }}<span v-if="page === 'overview'" class="heading-dot">.</span></h1><p>{{ page === 'overview' ? '把关注交给价哨，把时间留给生活。' : page === 'products' ? '收藏每一份心动，掌握每一次变化。' : page === 'notifications' ? '商品有变化，这里有消息。' : '让每一条提醒，都恰到好处。' }}</p></div><div class="page-heading-actions"><span class="date-label" v-if="page === 'overview'">{{ date }}</span><button v-if="page === 'overview' || page === 'products'" class="button primary" @click="adding = true"><AppIcon name="plus" :size="18" /> 添加商品</button></div></header>
        <div v-if="storageError" class="error-banner" role="alert">{{ storageError }}</div>
        <template v-if="page === 'overview' || page === 'products'">
          <div v-if="page === 'overview'" class="stats-grid"><button class="stat-card" @click="showFiltered('active')"><div class="stat-top"><span>监控中商品</span><span class="stat-icon blue"><AppIcon name="bag" :size="19" /></span></div><strong>{{ activeCount }}<small>件</small></strong><p><span class="tiny-dot" /> 已开启的监控配置</p></button><button class="stat-card" @click="navigate('products'); sort = 'drop'"><div class="stat-top"><span>发现降价</span><span class="stat-icon green"><AppIcon name="down" :size="19" /></span></div><strong>{{ dropCount }}<small>件</small></strong><p><b class="green-text">¥{{ money(potential) }}</b> 比初始演示价少</p></button><button class="stat-card" @click="showFiltered('reached')"><div class="stat-top"><span>已达目标价</span><span class="stat-icon orange"><AppIcon name="spark" :size="19" /></span></div><strong>{{ targetCount }}<small>件</small></strong><p>心动价格，已经出现</p></button><button class="stat-card" @click="navigate('products')"><div class="stat-top"><span>优惠活动</span><span class="stat-icon purple"><AppIcon name="tag" :size="19" /></span></div><strong>{{ promotionCount }}<small>项</small></strong><p>当前在售示例的优惠</p></button></div>
          <div class="demo-banner"><span class="banner-icon"><AppIcon name="spark" :size="18" /></span><div><strong>先体验，再接入</strong><span>支持粘贴分享内容获取商品信息；示例仍为演示数据，持续监控和微信尚未启用。</span></div><button @click="help = true">了解初版 <AppIcon name="chevron" :size="14" /></button></div>
          <ProductList :products="products" :all-count="products.length" :group="group" v-model:search="search" v-model:platform="platform" v-model:filter="filter" v-model:sort="sort" @detail="selectedId = $event" @toggle="store.toggle" @add="adding = true" @clear-group="group = ''" />
          <div class="bottom-grid"><section class="tip-card"><span class="tip-icon"><AppIcon name="chat" :size="24" /></span><div><h3>好价消息，也能来到微信</h3><p>接入通知通道后，让降价和商品变化主动找到你。</p></div><button class="button small" @click="navigate('settings')">通知设置 <AppIcon name="chevron" :size="13" /></button></section><section class="tip-card quiet-tip"><span class="tip-icon"><AppIcon name="moon" :size="23" /></span><div><h3>关注好价，也照顾生活</h3><p>{{ preferences.quiet ? `已保存免打扰偏好 ${preferences.start} — ${preferences.end}` : '可以在设置中开启免打扰偏好' }}</p></div></section></div>
        </template>
        <NotificationCenter v-else-if="page === 'notifications'" :notices="notices" @read="store.markRead" @detail="selectedId = $event" @settings="navigate('settings')" />
        <NotificationSettings v-else :preferences="preferences" @save="store.savePreferences" @test="store.testNotice" />
        <footer class="workspace-footer"><span>价哨 Price Sentry <i>·</i> 为每一份心动，留意好价格</span><button @click="store.exportData"><AppIcon name="download" :size="14" /> 导出我的清单</button></footer>
      </main>
    </div>
    <AddProductModal v-if="adding" :on-save="store.add" @close="adding = false" />
    <ProductDetail v-if="selected" :key="selected.id" :product="selected" :on-refresh="store.refresh" @close="selectedId = null" @save="store.update" @remove="remove" @simulate="store.simulate" @toggle="store.toggle" />
    <BaseModal v-if="help" title="欢迎使用价哨初版" subtitle="一个可以操作的本地商品监控工作台。" @close="help = false"><div class="help-content"><h3>现在可以体验</h3><p>添加和删除商品、设置目标价、搜索和分组、暂停与恢复、查看演示价格曲线、生成站内提醒。所有修改保存到当前浏览器。</p><h3>试试一次完整流程</h3><ol><li>打开任意示例商品的「详情」。</li><li>设置目标价并保存，然后展开「体验一次商品变化」。</li><li>模拟降价或活动变化，前往通知中心查看触发结果。</li></ol><h3>真实接入仍待完成</h3><p>可通过后端解析分享链接并读取公开信息，纯淘口令需要配置数据接口。遇到登录验证时价格保持为空。当前没有定时任务、微信发送或跨设备账号同步，关闭页面不会自动监控。示例商品使用本地绘制的示意图，不是平台商品图片。</p><p>清除浏览器数据会删除本机清单。可使用页面底部的导出按钮保存 JSON 备份，初版暂未提供导入功能。</p><button class="button primary" @click="help = false">开始体验</button></div></BaseModal>
    <div v-if="toast" class="toast" role="status"><AppIcon name="check" :size="19" />{{ toast }}</div>
  </div>
</template>
