<!-- 公众号标签新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MpTagCreateReqVO, MpTagUpdateReqVO } from '@/api/mp/tag'

import { createTag, getTag, updateTag } from '@/api/mp/tag'

defineOptions({ name: 'MpTagForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref<'create' | 'update' | ''>('') // 表单类型：create 新增；update 编辑
const title = computed(() => `${formType.value === 'update' ? '编辑' : '新增'}公众号标签`)
const formLoading = ref(false)
const formData = ref<Partial<MpTagCreateReqVO & MpTagUpdateReqVO>>({
  accountId: -1,
  name: ''
})
const formRules: FormRules = {
  name: [{ required: true, message: '请输入标签名称', trigger: 'blur' }]
}
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id: number | undefined, accountId: number) {
  dialogVisible.value = true
  formType.value = id ? 'update' : 'create'
  resetForm()
  formData.value.accountId = accountId
  if (!id) return
  formLoading.value = true
  try {
    formData.value = await getTag(id)
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value
    if (formType.value === 'create') {
      await createTag(data as MpTagCreateReqVO)
      message.success(t('common.createSuccess'))
    } else {
      await updateTag(data as MpTagUpdateReqVO)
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
    accountId: -1,
    name: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="标签名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入标签名称" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
