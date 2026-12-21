<!-- 用户组新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { BpmUserGroupSaveReqVO } from '@/api/bpm/user-group'

import { createUserGroup, getUserGroup, updateUserGroup } from '@/api/bpm/user-group'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'UserGroupForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}用户组`)
const formLoading = ref(false)
const defaultData: Partial<BpmUserGroupSaveReqVO> = {
  id: undefined,
  name: undefined,
  description: undefined,
  userIds: undefined,
  status: CommonStatusEnum.ENABLE
}
const formData = ref<Partial<BpmUserGroupSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<BpmUserGroupSaveReqVO>>({
  name: [{ required: true, message: '组名不能为空', trigger: 'blur' }],
  description: [{ required: true, message: '描述不能为空', trigger: 'blur' }],
  userIds: [{ required: true, message: '成员不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getUserGroup(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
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
    const data = formData.value as BpmUserGroupSaveReqVO
    if (!formData.value.id) {
      await createUserGroup(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateUserGroup(data)
      message.success(t('common.updateSuccess'))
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="组名" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入组名" />
      </ElFormItem>
      <ElFormItem label="描述">
        <ElInput v-model="formData.description" placeholder="请输入描述" type="textarea" />
      </ElFormItem>
      <ElFormItem label="成员" prop="userIds">
        <UserSelect v-model="formData.userIds" multiple placeholder="请选择成员" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElRadioGroup v-model="formData.status">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
