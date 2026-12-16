<!-- 设备台账导入表单 -->
<script lang="ts" setup>
import type { MesDvMachineryImportRespVO } from '@/api/mes/dv/machinery'

import { importMachinery, importMachineryTemplate } from '@/api/mes/dv/machinery'
import { ExcelImportForm, formatExcelImportSummary } from '@/components/excel-import-form'

defineOptions({ name: 'MachineryImportForm' })
const emit = defineEmits<{ success: [] }>()

const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 打开弹窗 */
function open() {
  importFormRef.value?.open()
}

/** 拼接设备导入结果：新增、更新和失败的设备编码 */
function formatResult(result: MesDvMachineryImportRespVO) {
  return formatExcelImportSummary({
    createNames: result.createCodes,
    updateNames: result.updateCodes,
    failureNames: result.failureCodes
  })
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <ExcelImportForm
    ref="importFormRef"
    title="设备导入"
    :import-api="importMachinery"
    :template-api="importMachineryTemplate"
    template-file-name="设备导入模板.xls"
    update-support-text="是否更新已经存在的设备数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
