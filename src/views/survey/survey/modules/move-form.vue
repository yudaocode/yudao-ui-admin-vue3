<!-- 问卷移动到分组 -->
<script lang="ts" setup>
import { updateSurveyGroup } from '@/api/survey/survey'
import { SurveyGroupSelect } from '@/views/survey/group/components'

defineOptions({ name: 'SurveyMoveForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const ids = ref<number[]>([])
const groupId = ref<number | null>() // 空表示未分组

/** 打开弹窗 */
function open(surveyIds: number[], currentGroupId: number | null = null) {
  resetForm()
  ids.value = [...surveyIds]
  groupId.value = currentGroupId
  dialogVisible.value = true
}

/** 提交移动 */
async function submitForm() {
  formLoading.value = true
  try {
    // 提交请求
    await updateSurveyGroup({ ids: ids.value, groupId: groupId.value ?? null })
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  ids.value = []
  groupId.value = null
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="移动到分组" width="420" destroy-on-close>
    <ElForm v-loading="formLoading" label-width="80px">
      <ElFormItem label="问卷数量">{{ ids.length }} 份</ElFormItem>
      <ElFormItem label="目标分组">
        <SurveyGroupSelect v-model="groupId" clearable placeholder="未分组" class="!w-full" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
