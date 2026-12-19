<script lang="ts" setup>
import type { MesMdVendorImportRespVO } from '@/api/mes/md/vendor'

import { importVendor, importVendorTemplate } from '@/api/mes/md/vendor'
import { ExcelImportForm, formatExcelImportSummary } from '@/components/excel-import-form'

defineOptions({ name: 'MdVendorImportForm' })
const emit = defineEmits<{ success: [] }>()

const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 打开弹窗 */
function open() {
  importFormRef.value?.open()
}

/** 拼接供应商导入结果：新增、更新和失败的供应商编码 */
function formatResult(result: MesMdVendorImportRespVO) {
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
    title="供应商导入"
    :import-api="importVendor"
    :template-api="importVendorTemplate"
    template-file-name="供应商导入模板.xls"
    update-support-text="是否更新已经存在的供应商数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
