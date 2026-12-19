<script setup lang="ts">
/**
 * Word 文档容器（Univer docs + yudao-univer，yudao-univer 接入 Y5）：设计器、后台预览、匿名分享三个入口共用。
 *
 * 文档运行时是外置资源包的 docs 入口，首次用到时才下载（见 univerDocs.ts）；本组件只通过它暴露的接口操作文档，
 * 宿主的包里没有 Univer。组件卸载、重建文档时销毁 Univer 实例。
 * 查看（view）显示的是服务端按查询参数填好数据的文档快照，浏览器不取数、不填数；设计器（edit）读写带明细行配置的模板快照。
 */
import type {
  AjWordRowLoop,
  AjWordSelection,
  UniverDocHandle,
  UniverDocMountOptions
} from './univer-docs'

import { loadUniverDocsRuntime } from './univer-docs'

defineOptions({ name: 'AjUniverDoc' })

const emit = defineEmits<{
  ready: []
  error: [error: Error]
  // 光标、选区变化（设计器）
  selection: [selection: AjWordSelection]
}>()

const containerRef = ref<HTMLElement>()
const loading = ref(false)
const errorMessage = ref('')

let handle: UniverDocHandle | null = null
// 当前文档挂载的节点：每次创建各用一个子节点，销毁时连同节点一起移除
let mountElement: HTMLElement | null = null
// 组件是否已卸载：卸载后才完成的创建直接销毁
let destroyed = false

/** 在组件内显示加载失败的提示并通知宿主；返回统一成 Error 的失败原因，由调用方继续抛出 */
function fail(error: unknown) {
  const failure = error instanceof Error ? error : new Error(String(error))
  errorMessage.value = failure.message
  emit('error', failure)
  return failure
}

/** 销毁当前文档 */
async function destroy() {
  const current = handle
  handle = null
  if (current) {
    try {
      current.dispose()
    } catch (error) {
      console.warn('[AjUniverDoc] 销毁文档失败', error)
    }
  }
  mountElement?.remove()
  mountElement = null
}

/**
 * 创建文档
 *
 * @param snapshot Univer 文档快照；为空时新建空文档
 * @param options mode 为 edit（设计器）或 view（只读查看）
 */
async function create(
  snapshot: Record<string, any> | null,
  options: Pick<UniverDocMountOptions, 'mode'> = {}
) {
  await destroy()
  loading.value = true
  errorMessage.value = ''
  try {
    // 1. 加载外置运行时的 docs 入口（首次下载，之后复用）
    const runtime = await loadUniverDocsRuntime()
    if (destroyed || !containerRef.value) {
      return
    }
    // 2. 挂到新的子节点上创建文档；创建失败时移除节点
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    mountElement = element
    let created: UniverDocHandle
    try {
      created = await runtime.mountDocument(element, snapshot, {
        ...options,
        onSelection: (selection) => emit('selection', selection)
      })
    } catch (error) {
      element.remove()
      throw error
    }
    // 3. 创建期间已离开页面：卸载时的销毁拿不到这个实例，在这里销毁
    if (destroyed) {
      created.dispose()
      element.remove()
      return
    }
    handle = created
    emit('ready')
  } catch (error) {
    throw fail(error)
  } finally {
    loading.value = false
  }
}

/** 文档尚未创建（或已销毁）时抛错 */
function requireHandle() {
  if (!handle) {
    throw new Error('Word 文档尚未就绪')
  }
  return handle
}

/** 当前文档的快照（设计器保存用，带明细行配置） */
function getSnapshot() {
  return requireHandle().save()
}

/** 在光标处插入文字（字段占位符） */
function insertText(text: string) {
  return requireHandle().insertText(text)
}

/** 光标所在的表格行 */
function getActiveRow() {
  return handle?.getActiveRow() ?? null
}

/** 设置表格行的明细循环 */
function setRowLoop(tableId: string, rowIndex: number, config: AjWordRowLoop | null) {
  return requireHandle().setRowLoop(tableId, rowIndex, config)
}

/** 全部明细行配置 */
function getRowLoops() {
  return handle?.getRowLoops() ?? {}
}

/** 文档是否已挂载 */
function isReady() {
  return !!handle
}

/** 卸载 */
onBeforeUnmount(() => {
  destroyed = true
  destroy()
})

defineExpose({
  create,
  destroy,
  getSnapshot,
  insertText,
  getActiveRow,
  setRowLoop,
  getRowLoops,
  isReady
})
</script>

<template>
  <div v-loading="loading" class="relative wh-full">
    <!-- 文档直接挂在宿主页面里：运行时的样式都带 univer- 前缀，不影响宿主 -->
    <div ref="containerRef" class="aj-univer-doc wh-full"></div>
    <el-alert
      v-if="errorMessage"
      class="absolute left-16px right-16px top-16px z-10 !w-auto"
      type="error"
      show-icon
      :closable="false"
      :title="errorMessage"
    />
  </div>
</template>
