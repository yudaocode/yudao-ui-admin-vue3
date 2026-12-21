<!-- 客户导入窗口 -->
<script lang="ts" setup>
import type { CrmCustomerImportRespVO } from '@/api/crm/customer'

import { importCustomer, importCustomerTemplate } from '@/api/crm/customer'
import { ExcelImportForm, formatExcelImportSummary } from '@/components/excel-import-form'
import { getCurrentUserId } from '@/utils/auth'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'CrmCustomerImportForm' })
const emit = defineEmits<{ success: [] }>()

const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()
const ownerUserId = ref<number>()

/** 打开弹窗 */
function open() {
  importFormRef.value?.open()
  ownerUserId.value = getCurrentUserId()
}

/** 导入客户：附带所选负责人 */
function handleImport(file: File, updateSupport: boolean) {
  return importCustomer({ file, updateSupport, ownerUserId: ownerUserId.value })
}

/** 拼接客户导入结果：新增、更新和失败的客户名 */
function formatResult(result: CrmCustomerImportRespVO) {
  return formatExcelImportSummary({
    createNames: result.createCustomerNames,
    updateNames: result.updateCustomerNames,
    failureNames: result.failureCustomerNames
  })
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <ExcelImportForm
    ref="importFormRef"
    title="客户导入"
    :import-api="handleImport"
    :template-api="importCustomerTemplate"
    template-file-name="客户导入模板.xls"
    update-support-text="是否更新已经存在的客户数据（“客户名称”重复）"
    :format-result="formatResult"
    @success="emit('success')"
  >
    <div class="flex items-center my-10px">
      <span class="mr-10px">负责人</span>
      <UserSelect v-model="ownerUserId" placeholder="请选择负责人" class="!w-240px" />
    </div>
  </ExcelImportForm>
</template>
