<script lang="ts" setup>
import type { AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import { getDataSet } from '@/api/report/ajreport/data-set'

defineOptions({ name: 'ReportAjDataSetPreview' })

const JsonEditor = defineAsyncComponent(() => import('@/components/json-editor/json-editor.vue'))

const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const loading = ref(false)
const sampleResult = ref<any>({}) // 已保存的结果案例

/** 打开弹窗：展示已保存的 sampleResult */
async function open(row: AjDataSetRespVO) {
  dialogVisible.value = true
  dialogTitle.value = row.name
  sampleResult.value = {}
  loading.value = true
  try {
    const data = await getDataSet(row.id!)
    if (data.sampleResult) {
      try {
        sampleResult.value = JSON.parse(data.sampleResult)
      } catch {
        message.error('结果案例不是合法的 JSON')
      }
    }
  } finally {
    loading.value = false
  }
}

defineExpose({ open }) // 提供 open 方法，用于打开弹窗
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="70%" :loading="loading">
    <!-- 只读展示已保存的结果案例（view 模式，对应 Vben JsonViewer）；JSON 编辑器较重，异步加载，不进列表页的同步依赖 -->
    <JsonEditor v-model="sampleResult" mode="view" height="420px" />
    <template #footer>
      <el-button type="primary" @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
