<!-- TMS 运输订单导入弹窗 -->
<script lang="ts" setup>
import type { TmsOrderImportRespVO } from '@/api/tms/order'

import { getImportTemplate, importOrder } from '@/api/tms/order'
import { ExcelImportForm } from '@/components/excel-import-form'

defineOptions({ name: 'TmsOrderImportForm' })
const emit = defineEmits<{ success: [] }>()

const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 打开弹窗 */
function open() {
  importFormRef.value?.open()
}

/** 拼接导入结果：成功、跳过和失败行 */
function formatResult(result: TmsOrderImportRespVO) {
  const failures = Object.entries(result.failureReasons || {})
  const lines = [
    `成功创建订单：${result.successOrderCount} 单（${result.successRowCount} 行货物）`,
    `重复单号跳过：${result.skipOrderCount} 单`,
    `校验失败：${failures.length} 行`,
    ...failures.map(([rowNo, reason]) => `第 ${rowNo} 行：${reason}`)
  ]
  return lines.join('\n')
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <ExcelImportForm
    ref="importFormRef"
    :format-result="formatResult"
    :import-api="importOrder"
    :template-api="getImportTemplate"
    template-file-name="运输订单导入模板.xls"
    title="运输订单导入"
    @success="emit('success')"
  />
</template>
