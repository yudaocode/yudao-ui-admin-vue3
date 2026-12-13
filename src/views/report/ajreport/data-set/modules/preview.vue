<script lang="ts" setup>
import type { AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import { getDataSet } from '@/api/report/ajreport/data-set'
import { JsonViewer } from '@/components/json-viewer'

defineOptions({ name: 'ReportAjDataSetPreview' })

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
        JSON.parse(data.sampleResult)
        // 传原文给 JsonViewer 解析，较长的数字（如雪花编号）不丢精度
        sampleResult.value = data.sampleResult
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
    <!-- 只读展示已保存的结果案例：JSON 树默认展开 3 层，可折叠 -->
    <div class="h-420px overflow-auto">
      <JsonViewer :value="sampleResult" :expand-depth="3" copyable boxed />
    </div>
    <template #footer>
      <el-button type="primary" @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
