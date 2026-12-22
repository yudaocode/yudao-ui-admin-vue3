<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BrokerageUserCreateReqVO, BrokerageUserRespVO } from '@/api/mall/trade/brokerage/user'
import type { MemberUserRespVO } from '@/api/member/user'

import { createBrokerageUser, getBrokerageUser } from '@/api/mall/trade/brokerage/user'
import { getUser } from '@/api/member/user'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'BrokerageUserCreateForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<Partial<BrokerageUserCreateReqVO>>({
  userId: undefined,
  bindUserId: undefined
})
const formRef = ref<FormInstance>()
const formRules = reactive({
  userId: [{ required: true, message: '分销员不能为空', trigger: 'blur' }],
  bindUserId: [{ required: true, message: '推广人不能为空', trigger: 'blur' }]
})
const userInfo = reactive<{
  bindUser: BrokerageUserRespVO | undefined
  user: MemberUserRespVO | undefined
}>({
  bindUser: undefined,
  user: undefined
}) // 查询到的推广员和分销员

/** 打开表单 */
async function open() {
  resetForm()
  dialogVisible.value = true
}

/** 创建分销员 */
async function submitForm() {
  if (formLoading.value) {
    return
  }
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }

  formLoading.value = true
  try {
    // 提交请求
    await createBrokerageUser(formData.value as BrokerageUserCreateReqVO)
    message.success(t('common.createSuccess'))
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    userId: undefined,
    bindUserId: undefined
  }
  formRef.value?.resetFields()

  userInfo.bindUser = undefined
  userInfo.user = undefined
}

/** 查询推广员和分销员 */
async function handleGetUser(id: any, userType: string) {
  if (!id) {
    message.warning(`请先输入${userType}编号后重试！！！`)
    return
  }
  if (userType === '推广员' && formData.value.bindUserId === formData.value.userId) {
    message.error('不能绑定自己为推广人')
    return
  }
  const user = userType === '推广员' ? await getBrokerageUser(id) : await getUser(id)
  if (userType === '推广员') {
    userInfo.bindUser = user as BrokerageUserRespVO
  } else {
    userInfo.user = user as MemberUserRespVO
  }
  if (!user) {
    message.warning(`${userType}不存在`)
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="创建分销员" width="800">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90"
    >
      <ElRow :gutter="20">
        <ElCol :span="12" :xs="24">
          <ElFormItem label="分销员" prop="userId">
            <ElInput
              v-model="formData.userId"
              v-loading="formLoading"
              placeholder="请输入分销员编号"
            >
              <template #append>
                <ElButton @click="handleGetUser(formData.userId, '分销员')">
                  <Icon class="mr-5px" icon="ep:search" />
                </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
          <!-- 展示分销员的信息 -->
          <ElDescriptions v-if="userInfo.user" :column="1" border>
            <ElDescriptionsItem label="头像">
              <ElAvatar :src="userInfo.user?.avatar" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="昵称">{{ userInfo.user?.nickname }}</ElDescriptionsItem>
          </ElDescriptions>
        </ElCol>

        <ElCol :span="12" :xs="24">
          <ElFormItem label="上级推广人" prop="bindUserId">
            <ElInput
              v-model="formData.bindUserId"
              v-loading="formLoading"
              placeholder="请输入推广员编号"
            >
              <template #append>
                <ElButton @click="handleGetUser(formData.bindUserId, '推广员')">
                  <Icon class="mr-5px" icon="ep:search" />
                </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
          <!-- 展示上级推广人的信息 -->
          <ElDescriptions v-if="userInfo.bindUser" :column="1" border>
            <ElDescriptionsItem label="头像">
              <ElAvatar :src="userInfo.bindUser?.avatar" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="昵称">
              {{ userInfo.bindUser?.nickname }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="推广资格">
              <ElTag v-if="userInfo.bindUser?.brokerageEnabled">有</ElTag>
              <ElTag v-else type="info">无</ElTag>
            </ElDescriptionsItem>
            <ElDescriptionsItem label="成为推广员的时间">
              {{ formatDateTime(userInfo.bindUser?.brokerageTime) }}
            </ElDescriptionsItem>
          </ElDescriptions>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
