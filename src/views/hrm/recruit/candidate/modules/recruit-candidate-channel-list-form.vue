<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import { updateRecruitCandidateChannel } from '@/api/hrm/recruit/candidate'
import { RecruitChannelSelect } from '@/views/hrm/recruit/channel/components'
import { useBatchOperation } from '@/views/hrm/utils'

defineOptions({ name: 'HrmRecruitCandidateChannelListForm' })

const emit = defineEmits<{
  success: []
}>()

const { executeBatch } = useBatchOperation()

const dialogVisible = ref(false)
const formLoading = ref(false)
const candidateIds = ref<number[]>([])
const formData = reactive({
  channelId: undefined as number | undefined
})
const formRules = reactive<FormRules>({
  channelId: [{ required: true, message: '招聘渠道不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open(ids: number[]) {
  candidateIds.value = [...ids]
  resetForm()
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const hasSuccess = await executeBatch(
      candidateIds.value.map((id) =>
        updateRecruitCandidateChannel({ id, channelId: formData.channelId! })
      )
    )
    if (!hasSuccess) {
      return
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.channelId = undefined
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="批量修改招聘渠道" width="520">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <el-form-item label="候选人数">
        <el-input :model-value="`${candidateIds.length} 人`" disabled />
      </el-form-item>
      <el-form-item label="招聘渠道" prop="channelId">
        <RecruitChannelSelect
          v-model="formData.channelId"
          :clearable="false"
          class="!w-1/1"
          placeholder="请选择招聘渠道"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">保存</el-button>
      <el-button @click="dialogVisible = false">取消</el-button>
    </template>
  </Dialog>
</template>
