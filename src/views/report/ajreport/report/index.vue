<!-- 报表查看页 -->
<script lang="ts" setup>
import type { Component } from 'vue'
import { useAppStore } from '@/store/modules/app'
import type { AjReportRespVO } from '@/api/report/ajreport/report'
import { getReportByCode } from '@/api/report/ajreport/report'
import { AJ_REPORT_TYPE } from '../utils/constants'

/**
 * 看表宿主页：业务菜单挂载的看表页（路由查询参数 reportCode）。
 * 先用 getReportByCode 取报表类型（打印模板的编码按不存在处理），再用对应类型的查看器渲染；
 * 查看器加 key（类型 + 编码），编码变化时重建，晚到的旧请求结果丢弃。
 */
defineOptions({ name: 'ReportAjReport' })

const viewers: Record<string, Component> = {
  [AJ_REPORT_TYPE.DASHBOARD]: defineAsyncComponent(() => import('../dashboard/viewer/index.vue')),
  [AJ_REPORT_TYPE.EXCEL]: defineAsyncComponent(() => import('../document/excel/viewer/index.vue')),
  [AJ_REPORT_TYPE.WORD]: defineAsyncComponent(() => import('../document/word/viewer/index.vue')),
  [AJ_REPORT_TYPE.PDF]: defineAsyncComponent(() => import('../document/pdf/viewer/index.vue'))
} // 各查看器体积大，按类型异步加载

const route = useRoute()
const appStore = useAppStore()

const loading = ref(false)
const errorMessage = ref('')
const report = ref<AjReportRespVO>()

const reportCode = computed(() => {
  const code = route.query.reportCode
  return String(Array.isArray(code) ? code[0] || '' : code || '').trim()
})
const viewerComponent = computed(() => (report.value ? viewers[report.value.type] : undefined))
const viewerKey = computed(() => `${report.value?.type}:${report.value?.code}`)

/**
 * 容器高度：视口高度减去顶部工具栏、标签栏、页脚（显示时）和内容区上下内边距，
 * 变量同 layout/components/AppView.vue
 */
const hostHeight = computed(
  () =>
    `calc(100vh - var(--top-tool-height) - var(--tags-view-height) - ${
      appStore.getFooter ? 'var(--app-footer-height) - ' : ''
    }2 * var(--app-content-padding))`
)

/**
 * 按编码取报表类型
 *
 * @param isStale 编码已经变了、或页面已离开时返回 true：晚到的结果丢弃，不盖掉新编码的内容
 */
async function load(code: string, isStale: () => boolean) {
  report.value = undefined
  errorMessage.value = ''
  if (!code) {
    loading.value = false
    errorMessage.value = '缺少报表编码（reportCode）'
    return
  }
  loading.value = true
  try {
    const result = await getReportByCode(code, true)
    if (isStale()) return
    if (!result) {
      errorMessage.value = '报表不存在或没有查看权限'
    } else if (!viewers[result.type]) {
      errorMessage.value = `暂不支持查看该类型的报表（${result.type}）`
    } else {
      report.value = result
    }
  } catch (error: any) {
    if (isStale()) return
    errorMessage.value = error?.message || '报表不存在或没有查看权限'
  } finally {
    if (!isStale()) loading.value = false
  }
}

watch(
  reportCode,
  (code, _oldCode, onCleanup) => {
    let stale = false
    onCleanup(() => (stale = true))
    load(code, () => stale)
  },
  { immediate: true }
)
</script>

<template>
  <!-- 看表宿主页：按报表编码取类型，再渲染对应类型的查看器（内嵌模式）。容器高度按布局的 CSS 变量计算 -->
  <div
    class="overflow-hidden bg-white"
    :style="{ height: hostHeight }"
    v-loading="loading"
  >
    <el-empty
      v-if="!loading && errorMessage"
      class="h-full"
      :description="errorMessage || '报表不存在或没有查看权限'"
    />
    <component
      :is="viewerComponent"
      v-else-if="viewerComponent && report"
      :key="viewerKey"
      :report-code="report.code"
      embedded
    />
  </div>
</template>
