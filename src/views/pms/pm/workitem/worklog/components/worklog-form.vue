<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsWorkItemWorkLogSaveReqVO } from '@/api/pms/pm/workitem/worklog'

import {
  createWorkItemWorkLog,
  getWorkItemWorkLog,
  updateWorkItemWorkLog
} from '@/api/pms/pm/workitem/worklog'

defineOptions({ name: 'PmsWorkItemWorkLogForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '登记'}工时`)
const formLoading = ref(false)
const currentRemainingHours = ref(0) // 打开时工作项的剩余工时
const formData = ref<PmsWorkItemWorkLogSaveReqVO>(getDefaultFormData())
const formRules = reactive<FormRules>({
  actualHours: [{ required: true, message: '请输入投入工时', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(workItemId: number, id?: number, remainingHours = 0) {
  dialogVisible.value = true
  resetForm()
  currentRemainingHours.value = remainingHours
  formData.value.workItemId = workItemId
  if (!id) {
    formData.value.remainingHours = Math.max(remainingHours - formData.value.actualHours, 0)
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getWorkItemWorkLog(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 根据投入工时建议剩余工时 */
function handleActualHoursChange(actualHours?: number) {
  if (formData.value.id) {
    return
  }
  formData.value.remainingHours = Math.max(currentRemainingHours.value - (actualHours ?? 0), 0)
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateWorkItemWorkLog(formData.value)
      message.success('更新成功')
    } else {
      await createWorkItemWorkLog(formData.value)
      message.success('登记成功')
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
  formData.value = getDefaultFormData()
  formRef.value?.resetFields()
}

/** 获得表单默认值 */
function getDefaultFormData(): PmsWorkItemWorkLogSaveReqVO {
  return {
    workItemId: 0,
    actualHours: 1,
    remainingHours: 0,
    description: ''
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="520px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <el-form-item label="投入工时" prop="actualHours">
        <el-input-number
          v-model="formData.actualHours"
          class="!w-100%"
          :min="1"
          @change="handleActualHoursChange"
        />
      </el-form-item>
      <el-form-item label="剩余工时" prop="remainingHours">
        <el-input-number v-model="formData.remainingHours" class="!w-100%" :min="0" />
      </el-form-item>
      <el-form-item label="工时说明" prop="description">
        <el-input
          v-model="formData.description"
          :rows="4"
          maxlength="500"
          placeholder="请输入本次工作内容"
          show-word-limit
          type="textarea"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
