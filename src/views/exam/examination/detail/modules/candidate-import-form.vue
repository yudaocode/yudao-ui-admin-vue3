<!-- 考生导入弹窗 -->
<script lang="ts" setup>
import type { ExamCandidateImportRespVO } from '@/api/exam/examination/candidate'

import { importCandidate, importCandidateTemplate } from '@/api/exam/examination/candidate'
import { ExcelImportForm, formatExcelImportFailures } from '@/components/excel-import-form'

defineOptions({ name: 'ExamCandidateImportForm' })

const props = defineProps<{
  examinationId: number // 考试编号
}>()
const emit = defineEmits<{ success: [] }>()

const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 打开弹窗 */
function open() {
  importFormRef.value?.open()
}

/** 导入考生：附带考试编号 */
function handleImport(file: File) {
  return importCandidate({ file, examinationId: props.examinationId })
}

/** 拼接考生导入结果：追加或恢复、跳过和失败各占一行，后接明细 */
function formatResult(result: ExamCandidateImportRespVO) {
  const { createNames, skipNames, failureNames } = result
  const createText = `成功追加/恢复 ${createNames.length} 人${formatNames(createNames)}`
  const skipText = `跳过（已在名单）${skipNames.length} 人${formatNames(skipNames)}`
  const failureText = `失败 ${Object.keys(failureNames).length} 条${formatExcelImportFailures(failureNames)}`
  return [createText, skipText, failureText].join('\n')
}

/** 拼接考生姓名 */
function formatNames(names: string[]) {
  return names.length > 0 ? `：${names.join('、')}` : ''
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <ExcelImportForm
    ref="importFormRef"
    title="导入考生"
    :import-api="handleImport"
    :template-api="importCandidateTemplate"
    template-file-name="考生导入模板.xls"
    :format-result="formatResult"
    @success="emit('success')"
  >
    <div class="mb-10px text-12px text-[var(--el-text-color-secondary)]">
      登录账号、手机号至少填写一项，用于匹配启用的用户；姓名仅用于核对。
    </div>
  </ExcelImportForm>
</template>
