<script lang="ts" setup>
import type { UserImportRespVO } from '@/api/system/user'

import { importUser, importUserTemplate } from '@/api/system/user'
import { ExcelImportForm, formatExcelImportSummary } from '@/components/excel-import-form'

defineOptions({ name: 'SystemUserImportForm' })
const emit = defineEmits<{ success: [] }>()

const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 打开弹窗 */
function open() {
  importFormRef.value?.open()
}

/** 拼接用户导入结果：新增、更新和失败的用户名 */
function formatResult(result: UserImportRespVO) {
  return formatExcelImportSummary({
    createNames: result.createUsernames,
    updateNames: result.updateUsernames,
    failureNames: result.failureUsernames
  })
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <ExcelImportForm
    ref="importFormRef"
    title="用户导入"
    :import-api="importUser"
    :template-api="importUserTemplate"
    template-file-name="用户导入模板.xls"
    update-support-text="是否更新已经存在的用户数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
