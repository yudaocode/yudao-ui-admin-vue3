<script lang="ts" setup>
import type { HrmEmployeeImportRespVO } from '@/api/hrm/employee'

import { importEmployee, importEmployeeTemplate } from '@/api/hrm/employee'
import { ExcelImportForm, formatExcelImportFailures } from '@/components/excel-import-form'

defineOptions({ name: 'HrmEmployeeImportForm' })
const emit = defineEmits<{ success: [] }>()

const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()
const duplicateStrategy = ref(3) // 重复员工处理策略：1 跳过，2 覆盖，3 判失败

/** 打开弹窗 */
function open() {
  duplicateStrategy.value = 3
  importFormRef.value?.open()
}

/** 导入员工档案：按所选策略处理重复员工 */
function handleImport(file: File) {
  return importEmployee(file, duplicateStrategy.value)
}

/** 拼接员工档案导入结果：新增、更新、跳过和失败的工号 */
function formatResult(result: HrmEmployeeImportRespVO) {
  const joinNames = (names: string[]) => names.map((name) => `< ${name} >`).join('')
  let text = '上传成功数量：' + result.createJobNumbers.length + ';'
  text += joinNames(result.createJobNumbers)
  text += '\n更新成功数量：' + result.updateJobNumbers.length + ';'
  text += joinNames(result.updateJobNumbers)
  text += '\n跳过数量：' + result.skipJobNumbers.length + ';'
  text += joinNames(result.skipJobNumbers)
  text += '\n更新失败数量：' + Object.keys(result.failureJobNumbers).length + ';'
  return text + formatExcelImportFailures(result.failureJobNumbers)
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <ExcelImportForm
    ref="importFormRef"
    title="员工档案导入"
    :import-api="handleImport"
    :template-api="importEmployeeTemplate"
    template-file-name="员工档案导入模板.xlsx"
    :format-result="formatResult"
    @success="emit('success')"
  >
    <div class="flex items-center justify-center mb-8px">
      <span>重复员工：</span>
      <el-radio-group v-model="duplicateStrategy">
        <el-radio :value="1">跳过</el-radio>
        <el-radio :value="2">覆盖</el-radio>
        <el-radio :value="3">判失败</el-radio>
      </el-radio-group>
    </div>
  </ExcelImportForm>
</template>
