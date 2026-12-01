<script setup lang="ts">
import { money, timestamp } from '../domain'
import { sourceText, titleSourceText, type ProductResolution } from '../resolution'
import ProductImage from './ProductImage.vue'
defineProps<{ result: ProductResolution }>()
</script>
<template>
  <section class="resolution-preview" aria-label="商品信息解析结果" aria-live="polite">
    <div class="resolution-heading"><ProductImage :src="result.imageUrl" kind="box" :alt="result.title || '商品图片'" /><div><strong>{{ result.title || '未获取名称，请在下方补充' }}</strong><p>{{ result.platform }} · 商品编号 {{ result.externalId }}</p><p>{{ result.priceLabel }}：{{ result.price === null ? '暂未获取' : `¥${money(result.price)}` }}</p></div></div>
    <p v-if="!result.imageUrl">暂未获取商品图片，当前显示占位图。</p>
    <p v-if="result.titleSource">标题来源：{{ titleSourceText[result.titleSource] }}</p>
    <p>信息来源：{{ sourceText[result.source] }} · {{ timestamp(result.fetchedAt) }}</p>
    <p v-if="result.shopName">店铺：{{ result.shopName }}</p>
    <p v-if="result.promotion">{{ result.promotion }}</p>
    <ul v-if="result.warnings.length"><li v-for="warning in result.warnings" :key="warning">{{ warning }}</li></ul>
    <a :href="result.url" target="_blank" rel="noopener noreferrer">打开商品原页核对</a>
  </section>
</template>
<style scoped>
.resolution-preview { border:1px solid #d8e4fa; background:#f8fbff; border-radius:10px; padding:16px; font-size:12px; color:var(--muted); line-height:1.7; }
.resolution-heading { display:flex; gap:14px; align-items:center; }.resolution-heading strong { color:var(--text); font-size:14px; }.resolution-preview p { margin:4px 0; }.resolution-preview ul { padding-left:18px; margin:10px 0; }.resolution-preview a { color:var(--blue); }
</style>
