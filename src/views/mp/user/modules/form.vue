<!-- 公众号粉丝编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MpTagSimpleRespVO } from '@/api/mp/tag'
import type { MpUserUpdateReqVO } from '@/api/mp/user'

import { getUser, updateUser } from '@/api/mp/user'
import { MpTagSelect } from '@/views/mp/tag/components'

defineOptions({ name: 'MpUserForm' })
defineProps<{
  tagOptions?: MpTagSimpleRespVO[] // 父页面已加载的同公众号标签
}>()
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<Partial<MpUserUpdateReqVO>>({
  id: undefined,
  nickname: undefined,
  remark: undefined,
  tagIds: [] as number[]
})
const formRules = reactive({})
const formRef = ref<FormInstance>()
const accountId = ref<number>() // 粉丝所属公众号的编号

/** 打开表单 */
async function open(id: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getUser(id)
      formData.value = data
      accountId.value = data.accountId
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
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
    await updateUser(formData.value as MpUserUpdateReqVO)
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
  formData.value = {
    id: undefined,
    nickname: undefined,
    remark: undefined,
    tagIds: [] as number[]
  }
  accountId.value = undefined
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="编辑公众号粉丝">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="昵称" prop="nickname">
        <ElInput v-model="formData.nickname" placeholder="请输入昵称" />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model="formData.remark" placeholder="请输入备注" />
      </ElFormItem>
      <ElFormItem label="标签" prop="tagIds">
        <MpTagSelect v-model="formData.tagIds" :account-id="accountId" :options="tagOptions" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
