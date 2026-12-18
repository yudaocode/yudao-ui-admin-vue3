<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsWorkItemStatusRespVO } from '@/api/pms/pm/workitem/status'

import {
  deleteWorkItemStatus,
  getWorkItemStatus,
  getWorkItemStatusList
} from '@/api/pms/pm/workitem/status'

defineOptions({ name: 'PmsWorkItemStatusDeleteForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref({
  id: undefined as number | undefined,
  statusName: '',
  transferStatusId: undefined as number | undefined
})
const formRules = reactive<FormRules>({
  transferStatusId: [{ required: true, message: '迁移目标状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const statusList = ref<PmsWorkItemStatusRespVO[]>([]) // 可迁移的目标状态

/** 打开表单 */
async function open(id: number) {
  dialogVisible.value = true
  resetForm()
  formLoading.value = true
  try {
    const status = await getWorkItemStatus(id)
    statusList.value = (await getWorkItemStatusList(status.projectId, status.workItemType)).filter(
      (item) => item.id !== id
    )
    formData.value.id = status.id
    formData.value.statusName = status.name
    formData.value.transferStatusId = statusList.value[0]?.id
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await deleteWorkItemStatus(formData.value.id!, formData.value.transferStatusId)
    message.success('状态已删除，工作项迁移完成')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    statusName: '',
    transferStatusId: undefined
  }
  statusList.value = []
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="迁移并删除状态" width="480px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="待删除状态">{{ formData.statusName }}</el-form-item>
      <el-form-item label="迁移到" prop="transferStatusId">
        <el-select v-model="formData.transferStatusId" class="!w-100%" placeholder="请选择目标状态">
          <el-option
            v-for="status in statusList"
            :key="status.id"
            :label="status.name"
            :value="status.id"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
