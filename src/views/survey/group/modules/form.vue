<!-- 问卷分组新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveyGroupSaveReqVO } from '@/api/survey/group'

import { createSurveyGroup, getSurveyGroup, updateSurveyGroup } from '@/api/survey/group'

import { SurveyGroupSelect } from '../components'

defineOptions({ name: 'SurveyGroupForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}分组`)
const formLoading = ref(false)
const defaultData: SurveyGroupSaveReqVO = {
  id: undefined,
  parentId: 0,
  name: '',
  sort: 0
}
const formData = ref<SurveyGroupSaveReqVO>({ ...defaultData })
const formRules = reactive<FormRules<SurveyGroupSaveReqVO>>({
  name: [
    { required: true, whitespace: true, message: '分组名称不能为空', trigger: 'blur' },
    { max: 50, message: '分组名称长度不能超过 50 个字符', trigger: 'blur' }
  ],
  parentId: [{ required: true, message: '上级分组不能为空', trigger: 'change' }],
  sort: [{ required: true, message: '显示排序不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number, parentId?: number) {
  resetForm()
  dialogVisible.value = true
  // 新增下级时，预设上级分组
  if (parentId !== undefined) {
    formData.value.parentId = parentId
  }
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getSurveyGroup(id)
    if (!data) {
      message.warning('记录不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = data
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
    if (formData.value.id) {
      await updateSurveyGroup(formData.value)
    } else {
      await createSurveyGroup(formData.value)
    }
    message.success('操作成功')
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
  <Dialog v-model="dialogVisible" :title="title" width="480">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="上级分组" prop="parentId">
        <SurveyGroupSelect
          v-model="formData.parentId"
          root-label="顶级分组"
          placeholder="请选择上级分组"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem label="分组名称" prop="name">
        <ElInput
          v-model="formData.name"
          maxlength="50"
          show-word-limit
          placeholder="请输入分组名称"
        />
      </ElFormItem>
      <ElFormItem label="显示排序" prop="sort">
        <ElInputNumber
          v-model="formData.sort"
          :min="0"
          :precision="0"
          controls-position="right"
          placeholder="请输入显示排序"
          class="!w-full"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
