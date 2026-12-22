<!-- 修改上级推广人 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BrokerageUserRespVO } from '@/api/mall/trade/brokerage/user'

import { getBrokerageUser, updateBindUser } from '@/api/mall/trade/brokerage/user'
import { parseId } from '@/utils'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'BrokerageUserUpdateForm' })
const emit = defineEmits<{ success: [value: boolean] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref()
const formRef = ref<FormInstance>()
const formRules = reactive({
  bindUserId: [{ required: true, message: '推广员人不能为空', trigger: 'blur' }]
})
const bindUser = ref<BrokerageUserRespVO>() // 查询到的推广员

/** 打开表单 */
async function open(row: BrokerageUserRespVO) {
  resetForm()
  // 设置数据
  formData.value.id = row.id
  formData.value.bindUserId = row.bindUserId
  // 反显上级推广人
  if (row.bindUserId) {
    await handleGetUser()
  }
  dialogVisible.value = true
}

/** 修改上级推广人 */
async function submitForm() {
  if (formLoading.value) {
    return
  }
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 未查找到合适的上级
  if (!bindUser.value || bindUser.value.id !== parseId(formData.value.bindUserId)) {
    message.error('请先查询并确认推广人')
    return
  }

  formLoading.value = true
  try {
    // 提交请求
    await updateBindUser(formData.value)
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    emit('success', true)
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    bindUserId: undefined
  }
  formRef.value?.resetFields()
  bindUser.value = undefined
}

/** 查询推广员 */
async function handleGetUser() {
  if (parseId(formData.value.bindUserId) === formData.value.id) {
    message.error('不能绑定自己为推广人')
    return
  }
  formLoading.value = true
  try {
    bindUser.value = await getBrokerageUser(formData.value.bindUserId)
    if (!bindUser.value) {
      message.warning('推广员不存在')
    }
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="修改上级推广人" width="500">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="推广人" prop="bindUserId">
        <ElInput
          v-model="formData.bindUserId"
          placeholder="请输入推广员编号"
          v-loading="formLoading"
        >
          <template #append>
            <ElButton @click="handleGetUser"><Icon icon="ep:search" class="mr-5px" /></ElButton>
          </template>
        </ElInput>
      </ElFormItem>
    </ElForm>
    <!-- 展示上级推广人的信息 -->
    <ElDescriptions v-if="bindUser" :column="1" border>
      <ElDescriptionsItem label="头像">
        <ElAvatar :src="bindUser.avatar" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="昵称">{{ bindUser.nickname }}</ElDescriptionsItem>
      <ElDescriptionsItem label="推广资格">
        <ElTag v-if="bindUser.brokerageEnabled">有</ElTag>
        <ElTag v-else type="info">无</ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="成为推广员的时间">
        {{ formatDateTime(bindUser.brokerageTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
