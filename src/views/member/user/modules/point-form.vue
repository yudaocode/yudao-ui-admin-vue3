<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MemberUserUpdatePointReqVO } from '@/api/member/user'

import { getUser, updateUserPoint } from '@/api/member/user'

defineOptions({ name: 'UpdatePointForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData = {
  id: undefined as number | undefined,
  nickname: undefined as string | undefined,
  point: 0,
  changePoint: 0,
  changeType: 1
}
const formData = ref({ ...defaultData })
const formRules = reactive<FormRules>({
  changePoint: [{ required: true, message: '变动积分不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

const pointResult = computed(
  () => formData.value.point + formData.value.changePoint * formData.value.changeType
) // 变动后的积分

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
      point: user.point!,
      changeType: 1, // 默认增加积分
      changePoint: 0 // 变动积分默认 0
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
  if (formData.value.changePoint < 1) {
    message.error('变动积分不能小于 1')
    return
  }
  if (pointResult.value < 0) {
    message.error('变动后的积分不能小于 0')
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data: MemberUserUpdatePointReqVO = {
      id: formData.value.id!,
      point: formData.value.changePoint * formData.value.changeType
    }
    await updateUserPoint(data)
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
  <Dialog v-model="dialogVisible" title="修改用户积分" width="600">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="用户编号" prop="id">
        <ElInput v-model="formData.id" class="!w-240px" disabled />
      </ElFormItem>
      <ElFormItem label="用户昵称" prop="nickname">
        <ElInput v-model="formData.nickname" class="!w-240px" disabled />
      </ElFormItem>
      <ElFormItem label="变动前积分" prop="point">
        <ElInputNumber v-model="formData.point" class="!w-240px" disabled />
      </ElFormItem>
      <ElFormItem label="变动类型" prop="changeType">
        <ElRadioGroup v-model="formData.changeType">
          <ElRadio :value="1">增加</ElRadio>
          <ElRadio :value="-1">减少</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="变动积分" prop="changePoint">
        <ElInputNumber v-model="formData.changePoint" :min="0" :precision="0" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="变动后积分">
        <ElInputNumber v-model="pointResult" class="!w-240px" disabled />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
