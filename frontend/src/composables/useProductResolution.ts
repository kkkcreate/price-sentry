import { onUnmounted, shallowRef } from 'vue'
import { resolveProduct, type ProductResolution } from '../resolution'

export function useProductResolution() {
  const result = shallowRef<ProductResolution | null>(null)
  const loading = shallowRef(false)
  const error = shallowRef('')
  let controller: AbortController | undefined
  function reset() {
    controller?.abort(); controller = undefined
    result.value = null; loading.value = false; error.value = ''
  }
  async function resolve(content: string, platform: string) {
    reset()
    const request = new AbortController()
    controller = request; loading.value = true
    const timer = setTimeout(() => request.abort('timeout'), 65000)
    try {
      const data = await resolveProduct(content, platform, request.signal)
      if (controller === request) result.value = data
      return controller === request ? data : null
    } catch (e) {
      if (controller === request) error.value = request.signal.aborted ? '获取信息超时，请稍后重试或手动保存商品链接。' : e instanceof Error ? e.message : '获取失败，请重试。'
      return null
    } finally {
      clearTimeout(timer)
      if (controller === request) { loading.value = false; controller = undefined }
    }
  }
  onUnmounted(reset)
  return { result, loading, error, resolve, reset }
}
