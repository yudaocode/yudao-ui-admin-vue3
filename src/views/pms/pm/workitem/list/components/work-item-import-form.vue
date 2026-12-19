<script lang="ts" setup>
import type { PmsWorkItemImportRespVO } from '@/api/pms/pm/workitem'

import { getWorkItemImportTemplate, importWorkItemList } from '@/api/pms/pm/workitem'
import { ExcelImportForm } from '@/components/excel-import-form'
import { DICT_TYPE, PmsWorkItemType } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'

defineOptions({ name: 'PmsWorkItemImportForm' })
const emit = defineEmits<{ success: [] }>()

const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()
const projectId = ref(0)
const workItemType = ref<number>(PmsWorkItemType.TASK)
const workItemTypeName = computed(() =>
  getDictLabel(DICT_TYPE.PMS_WORK_ITEM_TYPE, workItemType.value)
)

/** 打开弹窗 */
function open(currentProjectId: number, currentWorkItemType: number) {
  projectId.value = currentProjectId
  workItemType.value = currentWorkItemType
  importFormRef.value?.open()
}

/** 导入工作项：按当前项目和工作项类型导入 */
function handleImport(file: File) {
  return importWorkItemList(projectId.value, workItemType.value, file)
}

/** 拼接导入结果：成功数量、失败数量各占一行，失败原因每条一行 */
function formatResult(response: IResponse<PmsWorkItemImportRespVO>) {
  const failureEntries = Object.entries(response.data.failureReasons)
  let text = `导入成功数量：${response.data.successCount}`
  text += `\n导入失败数量：${failureEntries.length}`
  for (const [row, reason] of failureEntries) {
    text += `\n第 ${row} 行：${reason}`
  }
  return text
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <ExcelImportForm
    ref="importFormRef"
    :title="`${workItemTypeName}导入`"
    :import-api="handleImport"
    :template-api="getWorkItemImportTemplate"
    template-file-name="工作项导入模板.xlsx"
    :format-result="formatResult"
    @success="emit('success')"
  >
    <div class="mb-8px text-12px text-[var(--el-text-color-regular)]">
      处理人请填写用户编号，状态请填写当前项目的状态名称。优先级、缺陷类型可直接使用模板下拉（缺陷类型仅缺陷填写），标签支持多个名称（用逗号分隔）。
    </div>
  </ExcelImportForm>
</template>
