/**
 * 首页区块加载：挂载时加载一次，从其它页面返回时刷新
 *
 * @param request 查询数据
 * @param apply 写入数据，离开页面后不再调用
 */
// TODO @AI：是不是不应该抽个这样的类出来噢。。。
export function useHomeLoad<T>(request: () => Promise<T>, apply: (data: T) => void) {
  const loading = ref(false)
  const failed = ref(false)
  let left = false // 是否已离开页面；首次激活紧跟挂载，只有离开过才刷新

  /** 加载数据 */
  async function load() {
    loading.value = true
    failed.value = false
    try {
      const data = await request()
      if (!left) {
        apply(data)
      }
    } catch {
      // 失败只在本区块提示，可单独重试
      if (!left) {
        failed.value = true
      }
    } finally {
      loading.value = false
    }
  }

  /** 初始化 */
  onMounted(load)

  /** 离开页面 */
  onDeactivated(() => {
    left = true
  })

  /** 返回页面时刷新 */
  onActivated(async () => {
    if (!left) {
      return
    }
    left = false
    await load()
  })

  /** 卸载 */
  onUnmounted(() => {
    left = true
  })

  return {
    loading,
    failed,
    load
  }
}
