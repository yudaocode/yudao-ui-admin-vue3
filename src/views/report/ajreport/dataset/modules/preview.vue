<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="70%" :loading="loading">
    <!-- JSON 编辑器较重，异步加载，不进列表页的同步依赖 -->
    <JsonEditor v-model="sampleResult" mode="code" height="420px" />
    <template #footer>
      <el-button type="primary" @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import type { AjDataSetRespVO } from '@/api/report/ajreport/dataset'
import { getDataSet } from '@/api/report/ajreport/dataset'

defineOptions({ name: 'ReportAjDataSetPreview' })

const JsonEditor = defineAsyncComponent(() => import('@/components/JsonEditor/src/JsonEditor.vue'))

const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const loading = ref(false) // 加载中
const sampleResult = ref<any>({}) // 已保存的结果案例

/** 打开弹窗：展示已保存的 sampleResult */
const open = async (row: AjDataSetRespVO) => {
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
