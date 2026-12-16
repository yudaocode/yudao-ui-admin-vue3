<script lang="ts" setup>
import type { SalaryEmployeeInfoImportResponse } from '@/api/hrm/salary/employee-info'

import {
  getChangeSalaryImportTemplate,
  getFixSalaryImportTemplate,
  importChangeSalary,
  importFixSalary
} from '@/api/hrm/salary/employee-info'
import { ExcelImportForm } from '@/components/excel-import-form'

defineOptions({ name: 'HrmSalaryEmployeeInfoImportForm' })
const emit = defineEmits<{ success: [] }>()

const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()
const importType = ref<'change' | 'fix'>('fix') // 导入类型：fix 定薪，change 调薪
const typeName = computed(() => (importType.value === 'fix' ? '定薪' : '调薪'))

/** 打开弹窗 */
function open(type: 'change' | 'fix') {
  importType.value = type
  importFormRef.value?.open()
}

/** 按导入类型导入薪资档案 */
function handleImport(file: File) {
  return importType.value === 'fix' ? importFixSalary(file) : importChangeSalary(file)
}

/** 按导入类型下载模板 */
function handleDownloadTemplate() {
  return importType.value === 'fix' ? getFixSalaryImportTemplate() : getChangeSalaryImportTemplate()
}

/** 拼接导入结果：成功、失败数量各占一行，成功工号和失败原因各最多展示 10 条，失败原因每条一行 */
function formatResult(response: SalaryEmployeeInfoImportResponse) {
  const { successJobNumbers, failureJobNumbers } = response.data
  const failureEntries = Object.entries(failureJobNumbers)
  let text = `导入成功数量：${successJobNumbers.length}；`
  for (const jobNumber of successJobNumbers.slice(0, 10)) {
    text += `< ${jobNumber} >`
  }
  if (successJobNumbers.length > 10) {
    text += `其余 ${successJobNumbers.length - 10} 条已省略。`
  }
  text += `\n导入失败数量：${failureEntries.length}；`
  for (const [jobNumber, reason] of failureEntries.slice(0, 10)) {
    text += `\n< ${jobNumber}: ${reason} >`
  }
  if (failureEntries.length > 10) {
    text += `\n其余 ${failureEntries.length - 10} 条已省略。`
  }
  return text
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <ExcelImportForm
    ref="importFormRef"
    :title="`薪资档案${typeName}导入`"
    :import-api="handleImport"
    :template-api="handleDownloadTemplate"
    :template-file-name="`薪资档案${typeName}导入模板.xls`"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
