<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ImGroupManagerRespVO } from '@/api/im/manager/group'

import { banManagerGroup } from '@/api/im/manager/group'

defineOptions({ name: 'ImGroupBanForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = reactive({ id: 0, groupName: '', reason: '' })
const formRef = ref<FormInstance>()
const formRules = {
  reason: [{ required: true, whitespace: true, message: '封禁原因不能为空', trigger: 'blur' }]
}

/** 打开表单 */
function open(row: ImGroupManagerRespVO) {
  formData.id = row.id
  formData.groupName = row.name
  formData.reason = ''
  dialogVisible.value = true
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
    await banManagerGroup({ id: formData.id, reason: formData.reason })
    message.success('封禁成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <el-dialog v-model="dialogVisible" title="封禁群" width="500" :close-on-click-modal="false">
    <el-form :model="formData" :rules="formRules" ref="formRef" label-width="80px">
      <el-form-item label="群名称">
        <span>{{ formData.groupName }}</span>
      </el-form-item>
      <el-form-item label="封禁原因" prop="reason">
        <el-input
          v-model="formData.reason"
          type="textarea"
          :rows="3"
          maxlength="200"
          show-word-limit
          placeholder="请输入封禁原因"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :loading="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </el-dialog>
</template>
