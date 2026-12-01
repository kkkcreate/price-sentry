<script setup lang="ts">
import { computed, reactive, shallowRef, watch } from 'vue'
import { parseProductLink, type ProductInput } from '../domain'
import { useProductResolution } from '../composables/useProductResolution'
import ResolutionPreview from './ResolutionPreview.vue'
import BaseModal from './BaseModal.vue'
import AppIcon from './AppIcon.vue'
const props = defineProps<{ onSave: (input: ProductInput) => void }>()
const emit = defineEmits<{ close: [] }>()
const form = reactive({ url: '', name: '', spec: '', group: '心愿清单', target: '' })
const error = shallowRef('')
const platformHint = shallowRef('auto')
const { result, loading, error: resolveError, resolve, reset } = useProductResolution()
watch([() => form.url, platformHint], () => {
  if (result.value?.title === form.name) form.name = ''
  reset(); error.value = ''
}, { flush: 'sync' })
const detected = computed(() => { try { return parseProductLink(form.url) } catch { return null } })
async function getInfo() {
  error.value = ''
  const data = await resolve(form.url, platformHint.value)
  if (data?.title) form.name = data.title
}
function save() {
  error.value = ''
  try {
    const target = form.target.trim() ? Math.round(Number(form.target) * 100) : null
    if (loading.value) return
    props.onSave({ ...form, url: result.value?.url ?? form.url, target, resolution: result.value ?? undefined })
    emit('close')
  } catch (e) { error.value = e instanceof Error ? e.message : '保存失败，请重试。' }
}
</script>
<template>
  <BaseModal title="添加心动商品" subtitle="把链接放进来，下一次好价就有了方向。" @close="emit('close')">
    <form class="form-stack" @submit.prevent="save">
      <label>分享内容或商品口令 <span class="required">*</span><textarea v-model="form.url" autofocus required rows="3" placeholder="直接粘贴从淘宝、天猫或京东 App 复制的完整分享文本" maxlength="4000" /></label>
      <div class="resolve-actions"><label>口令平台<select v-model="platformHint"><option value="auto">自动识别</option><option value="taobao">淘宝 / 天猫</option><option value="jd">京东</option></select></label><button type="button" class="button primary" :disabled="loading || !form.url.trim()" @click="getInfo">{{ loading ? '正在获取商品信息…' : '获取商品信息' }}</button></div>
      <p v-if="detected && !result" class="detected"><AppIcon name="check" :size="16" /> 已识别 {{ detected.platform }}{{ detected.short ? '分享短链接' : '商品链接' }}</p>
      <p v-if="resolveError" class="form-error" role="alert">{{ resolveError }}</p>
      <ResolutionPreview v-if="result" :result="result" />
      <div class="info-box"><AppIcon name="info" :size="18" /><span>先获取信息并核对商品。纯淘口令需配置接口账号，京东请复制含链接的分享文本。未获取的价格保持为空；添加后暂不自动监控或发送微信。也可填写名称，仅保存链接与规则。</span></div>
      <label>商品名称 <span class="required">*</span><input v-model="form.name" required maxlength="200" placeholder="获取信息后自动填入，也可手动填写或修正" /></label>
      <div class="form-grid"><label>规格备注<input v-model="form.spec" maxlength="80" placeholder="例如：黑色 / 标准版" /></label><label>加入分组<select v-model="form.group"><option>心愿清单</option><option>数码装备</option><option>品质生活</option></select></label></div>
      <label>目标价格（元）<input v-model="form.target" type="number" min="0.01" max="1000000" step="0.01" placeholder="选填，达到这个价格时提醒我" /></label>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <footer class="modal-actions"><button type="button" class="button" @click="emit('close')">取消</button><button class="button primary" type="submit" :disabled="loading"><AppIcon name="plus" :size="18" /> 添加到监控清单</button></footer>
    </form>
  </BaseModal>
</template>
<style scoped>
.resolve-actions { display:flex; gap:12px; align-items:end; flex-wrap:wrap; }.resolve-actions label { flex:1; min-width:140px; }.resolve-actions button { min-height:42px; }
</style>
