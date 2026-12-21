<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MemberUserUpdateLevelReqVO } from '@/api/member/user'

import { getUser, updateUserLevel } from '@/api/member/user'
import { MemberLevelSelect } from '@/views/member/level/components'

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData = {
  id: undefined as number | undefined,
  nickname: undefined as string | undefined,
  levelId: undefined as number | undefined,
  reason: undefined as string | undefined
}
const formData = ref({ ...defaultData })
const formRules = reactive<FormRules>({
  reason: [{ required: true, message: '修改原因不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    return
  }
  formLoading.value = true
  try {
    const user = await getUser(id)
    if (!user) {
      message.error('会员用户不存在')
      dialogVisible.value = false
      return
    }
    formData.value = {
      id: user.id,
      nickname: user.nickname,
      levelId: user.levelId,
      reason: undefined
    }
  } finally {
    formLoading.value = false
  }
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
    const data: MemberUserUpdateLevelReqVO = {
      id: formData.value.id!,
      levelId: formData.value.levelId!,
      reason: formData.value.reason!
    }
    await updateUserLevel(data)
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="修改用户等级" width="600">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="用户编号" prop="id">
        <el-input v-model="formData.id" placeholder="请输入用户昵称" class="!w-240px" disabled />
      </el-form-item>
      <el-form-item label="用户昵称" prop="nickname">
        <el-input
          v-model="formData.nickname"
          placeholder="请输入用户昵称"
          class="!w-240px"
          disabled
        />
      </el-form-item>
      <el-form-item label="用户等级" prop="levelId">
        <MemberLevelSelect v-model="formData.levelId" />
      </el-form-item>
      <el-form-item label="修改原因" prop="reason">
        <el-input v-model="formData.reason" type="textarea" placeholder="请输入修改原因" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
