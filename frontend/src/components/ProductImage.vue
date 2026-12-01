<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import type { Art } from '../domain'
import { isSafeProductImage } from '../resolution'
import ProductArt from './ProductArt.vue'
const props = defineProps<{ src?: string | null; kind: Art; alt?: string }>()
const failed = shallowRef(false)
const image = computed(() => !failed.value && isSafeProductImage(props.src) ? props.src : null)
watch(() => props.src, () => { failed.value = false })
</script>
<template>
  <img v-if="image" class="product-photo" :src="image" :alt="alt || '商品图片'" loading="lazy" referrerpolicy="no-referrer" @error="failed = true" />
  <ProductArt v-else :kind="kind" />
</template>
<style scoped>
.product-photo { width:76px; height:76px; flex-shrink:0; object-fit:contain; background:#f7f8fa; border-radius:12px; }
</style>
