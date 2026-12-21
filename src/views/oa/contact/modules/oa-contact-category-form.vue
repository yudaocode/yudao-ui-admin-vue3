<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import type { OaContactCategoryRespVO } from '@/api/oa/contact/category'
import {
  createContactCategory,
  getContactCategory,
  updateContactCategory
} from '@/api/oa/contact/category'

defineOptions({ name: 'OaContactCategoryForm' })

const emit = defineEmits<{ success: [] }>() // 定义 success 事件，用于操作成功后的回调

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formData = ref<OaContactCategoryRespVO>({
  id: undefined,
  name: '',
  sort: 0
}) // 分类表单数据
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '分类名称不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '显示排序不能为空', trigger: 'blur' }]
}) // 分类表单校验规则

const formRef = ref<FormInstance>() // 表单 Ref

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  // 修改时，设置分类数据
  if (id !== undefined) {
    formLoading.value = true
    try {
      formData.value = await getContactCategory(id)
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
  if (formLoading.value) {
    return
  }
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createContactCategory(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateContactCategory(formData.value)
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
  formData.value = {
    id: undefined,
    name: '',
    sort: 0
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="480px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="分类名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入分类名称" maxlength="50" />
      </ElFormItem>
      <ElFormItem label="显示排序" prop="sort">
        <ElInputNumber v-model="formData.sort" :min="0" class="!w-full" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
