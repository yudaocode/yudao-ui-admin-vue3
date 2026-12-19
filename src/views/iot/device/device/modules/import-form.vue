<script lang="ts" setup>
import type { IotDeviceImportRespVO } from '@/api/iot/device/device'

import { importDevice, importDeviceTemplate } from '@/api/iot/device/device'
import { ExcelImportForm, formatExcelImportSummary } from '@/components/excel-import-form'

defineOptions({ name: 'IoTDeviceImportForm' })
const emit = defineEmits<{ success: [] }>()

const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 打开弹窗 */
function open() {
  importFormRef.value?.open()
}

/** 拼接设备导入结果：新增、更新和失败的设备名称 */
function formatResult(result: IotDeviceImportRespVO) {
  return formatExcelImportSummary({
    createNames: result.createDeviceNames,
    updateNames: result.updateDeviceNames,
    failureNames: result.failureDeviceNames
  })
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <ExcelImportForm
    ref="importFormRef"
    title="设备导入"
    :import-api="importDevice"
    :template-api="importDeviceTemplate"
    template-file-name="设备导入模板.xls"
    update-support-text="是否更新已经存在的设备数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
