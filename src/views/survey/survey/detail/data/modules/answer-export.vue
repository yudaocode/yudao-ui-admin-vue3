<!-- 导出答卷与附件 -->
<script lang="ts" setup>
import type { SurveyAnswerPageReqVO } from '@/api/survey/answer'

import { exportSurveyAnswer, exportSurveyAnswerAttachment } from '@/api/survey/answer'
import download from '@/utils/download'

import { useDataContext } from '../use-data-context'

defineOptions({ name: 'SurveyDataAnswerExport' })
const props = defineProps<{
  ids: number[] // 选中的答卷编号
  params?: SurveyAnswerPageReqVO // 已生效的查询参数，首次查询成功前为空
  total: number // 已生效条件下的答卷数，查询中或查询失败时为 0
}>()

const MAX_ATTACHMENT_COUNT = 500 // 单次最多导出附件的答卷数

const message = useMessage()
const { survey, surveyId } = useDataContext()

const loading = ref(false)

/** 导出 Excel，按已生效的查询条件 */
async function handleExport(expandMultiple: boolean) {
  // 确认期间列表可能刷新，先固定条件与份数
  const { params, total } = props
  if (!params) {
    return
  }
  try {
    await message.exportConfirm(`将按最近一次查询的条件导出 ${total} 份答卷，确定导出吗？`)
  } catch {
    return
  }
  loading.value = true
  try {
    const data = await exportSurveyAnswer({ ...params, expandMultiple })
    download.excel(data, `${survey.value.title}-答卷.xlsx`)
  } finally {
    loading.value = false
  }
}

/** 导出附件，未选择答卷时导出全部有效答卷的附件 */
async function handleExportAttachment() {
  if (props.ids.length > MAX_ATTACHMENT_COUNT) {
    message.warning(`单次最多导出 ${MAX_ATTACHMENT_COUNT} 份答卷的附件`)
    return
  }
  const ids = [...props.ids]
  try {
    await message.exportConfirm(
      ids.length
        ? `将导出选中 ${ids.length} 份答卷的附件，确定导出吗？`
        : '没有选择答卷，将导出全部有效答卷的附件，确定导出吗？'
    )
  } catch {
    return
  }
  loading.value = true
  try {
    const data = await exportSurveyAnswerAttachment(surveyId.value, ids)
    download.zip(data, `${survey.value.title}-附件.zip`)
  } finally {
    loading.value = false
  }
}

/** 选择导出内容 */
function handleCommand(command: 'attachment' | 'excel' | 'expand') {
  return command === 'attachment' ? handleExportAttachment() : handleExport(command === 'expand')
}
</script>

<template>
  <ElDropdown :disabled="loading" @command="handleCommand">
    <ElButton type="success" plain :loading="loading">导出</ElButton>
    <template #dropdown>
      <ElDropdownMenu>
        <ElDropdownItem command="excel" :disabled="total === 0">导出 Excel</ElDropdownItem>
        <ElDropdownItem command="expand" :disabled="total === 0">
          导出 Excel（多选按选项拆列）
        </ElDropdownItem>
        <ElDropdownItem command="attachment">导出附件</ElDropdownItem>
      </ElDropdownMenu>
    </template>
  </ElDropdown>
</template>
