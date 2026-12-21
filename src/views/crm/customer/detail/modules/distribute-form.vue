<!-- 分配客户表单弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { UserSimpleRespVO } from '@/api/system/user'

import { distributeCustomer } from '@/api/crm/customer'
import { getSimpleUserList } from '@/api/system/user'

const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const userOptions = ref<UserSimpleRespVO[]>([])
const defaultData = {
  id: undefined as number | undefined,
  ownerUserId: undefined as number | undefined
}
const formData = ref({ ...defaultData })
const formRules = reactive<FormRules>({
  ownerUserId: [{ required: true, message: '负责人不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.id = id
  // 获得用户列表
  userOptions.value = await getSimpleUserList()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    await distributeCustomer([formData.value.id!], formData.value.ownerUserId!)
    message.success('分配客户成功')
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
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="分配客户">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="负责人" prop="ownerUserId">
        <ElSelect v-model="formData.ownerUserId" class="w-1/1">
          <ElOption
            v-for="item in userOptions"
            :key="item.id"
            :label="item.nickname"
            :value="item.id"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
