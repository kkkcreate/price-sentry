<script setup lang="ts">
import { computed, reactive, shallowRef } from 'vue'
import { parseProductLink, type ProductInput } from '../domain'
import BaseModal from './BaseModal.vue'
import AppIcon from './AppIcon.vue'
const props = defineProps<{ onSave: (input: ProductInput) => void }>()
const emit = defineEmits<{ close: [] }>()
const form = reactive({ url: '', name: '', spec: '', group: '心愿清单', target: '' })
const error = shallowRef('')
const detected = computed(() => { try { return parseProductLink(form.url) } catch { return null } })
function save() {
  error.value = ''
  try {
    const target = form.target.trim() ? Math.round(Number(form.target) * 100) : null
    props.onSave({ ...form, target })
    emit('close')
  } catch (e) { error.value = e instanceof Error ? e.message : '保存失败，请重试。' }
}
</script>
<template>
  <BaseModal title="添加心动商品" subtitle="把链接放进来，下一次好价就有了方向。" @close="emit('close')">
    <form class="form-stack" @submit.prevent="save">
      <label>商品链接 <span class="required">*</span><textarea v-model="form.url" autofocus required rows="3" placeholder="粘贴淘宝、天猫、京东商品链接或分享文本" maxlength="2048" /></label>
      <p v-if="detected" class="detected"><AppIcon name="check" :size="16" /> 已识别 {{ detected.platform }}{{ detected.short ? '短链接 · 等待后续解析' : '商品链接' }}</p>
      <div class="info-box"><AppIcon name="info" :size="18" /><span>初版仅保存链接与规则。请手动填写商品名称；真实价格、优惠和下架状态将在接入数据源后获取。</span></div>
      <label>商品名称 <span class="required">*</span><input v-model="form.name" required maxlength="100" placeholder="例如：一直想买的降噪耳机" /></label>
      <div class="form-grid"><label>规格备注<input v-model="form.spec" maxlength="80" placeholder="例如：黑色 / 标准版" /></label><label>加入分组<select v-model="form.group"><option>心愿清单</option><option>数码装备</option><option>品质生活</option></select></label></div>
      <label>目标价格（元）<input v-model="form.target" type="number" min="0.01" max="1000000" step="0.01" placeholder="选填，达到这个价格时提醒我" /></label>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <footer class="modal-actions"><button type="button" class="button" @click="emit('close')">取消</button><button class="button primary" type="submit"><AppIcon name="plus" :size="18" /> 添加到监控清单</button></footer>
    </form>
  </BaseModal>
</template>
