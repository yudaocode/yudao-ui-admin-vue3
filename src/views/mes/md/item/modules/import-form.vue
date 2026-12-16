<script lang="ts" setup>
import type { MesMdItemImportRespVO } from '@/api/mes/md/item'

import { importItem, importItemTemplate } from '@/api/mes/md/item'
import { ExcelImportForm, formatExcelImportSummary } from '@/components/excel-import-form'

defineOptions({ name: 'MdItemImportForm' })
const emit = defineEmits<{ success: [] }>()

const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 打开弹窗 */
function open() {
  importFormRef.value?.open()
}

/** 拼接物料导入结果：新增、更新和失败的物料编码 */
function formatResult(result: MesMdItemImportRespVO) {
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
    title="物料导入"
    :import-api="importItem"
    :template-api="importItemTemplate"
    template-file-name="物料导入模板.xls"
    update-support-text="是否更新已经存在的物料数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
