<!-- 项目分组新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsProjectGroupRespVO, PmsProjectGroupSaveReqVO } from '@/api/pms/pm/project/group'

import { createProjectGroup, updateProjectGroup } from '@/api/pms/pm/project/group'

defineOptions({ name: 'PmsProjectGroupForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}项目分组`)
const formLoading = ref(false)
const defaultData: PmsProjectGroupSaveReqVO = { name: '' }
const formData = ref<PmsProjectGroupSaveReqVO>({ ...defaultData })
const formRules = reactive<FormRules<PmsProjectGroupSaveReqVO>>({
  name: [
    { required: true, whitespace: true, message: '分组名称不能为空', trigger: 'blur' },
    { max: 20, message: '分组名称不能超过 20 个字符', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(group?: PmsProjectGroupRespVO) {
  dialogVisible.value = true
  resetForm()
  if (group) {
    formData.value = { ...group }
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
    if (!formData.value.id) {
      await createProjectGroup(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateProjectGroup(formData.value)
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
  <Dialog v-model="dialogVisible" :title="title" width="520px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="92px"
    >
      <ElFormItem label="分组名称" prop="name">
        <ElInput
          v-model="formData.name"
          maxlength="20"
          placeholder="请输入分组名称"
          show-word-limit
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
