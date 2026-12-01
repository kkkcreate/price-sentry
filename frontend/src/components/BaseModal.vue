<script setup lang="ts">
import { inject, onMounted, onUnmounted, useTemplateRef, type Ref } from 'vue'
import AppIcon from './AppIcon.vue'
defineProps<{ title: string; subtitle?: string; wide?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const toast = inject<Readonly<Ref<string>>>('sentry-toast')
const previous = document.activeElement as HTMLElement | null
onMounted(() => { dialog.value?.showModal() })
onUnmounted(() => { previous?.focus() })
</script>
<template>
  <dialog ref="dialog" class="modal" :class="{ wide }" @cancel.prevent="emit('close')" @click="(e) => { if (e.target === dialog) emit('close') }">
    <div class="modal-inner"><header class="modal-heading"><div><h2>{{ title }}</h2><p v-if="subtitle">{{ subtitle }}</p></div><button class="icon-button" aria-label="关闭弹窗" @click="emit('close')"><AppIcon name="close" /></button></header><slot /><p v-if="toast" class="modal-feedback" role="status">{{ toast }}</p></div>
  </dialog>
</template>
<style scoped>
.modal { border:0; padding:0; width:min(560px,calc(100vw - 32px)); max-height:90dvh; border-radius:20px; box-shadow:0 24px 100px #13213d33; color:var(--text); }
.modal-feedback { position:sticky; bottom:0; margin:20px 0 0; background:#eaf7f1; color:#347e62; border:1px solid #d6ecdf; border-radius:8px; padding:12px 16px; font-size:13px; line-height:1.8; }
.modal.wide { width:min(820px,calc(100vw - 32px)); }.modal::backdrop { background:#13213d66; backdrop-filter:blur(4px); }.modal-inner { padding:28px; }.modal-heading { display:flex; align-items:flex-start; justify-content:space-between; gap:20px; margin-bottom:24px; }.modal-heading h2 { margin:0; font-size:23px; }.modal-heading p { color:var(--muted); margin:8px 0 0; font-size:14px; }
@media(max-width:600px) { .modal-inner { padding:20px; } }
</style>
