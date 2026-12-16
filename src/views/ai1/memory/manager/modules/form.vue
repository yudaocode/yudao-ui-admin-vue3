<!-- 长期记忆编辑表单 -->
<script setup lang="ts">
import { getMemory, updateMemory } from '@/api/ai1/memory'
import type { FormInstance } from 'element-plus'

defineOptions({ name: 'AiMemoryForm' })

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref({
  id: 0,
  content: ''
})
const formRules = reactive({
  content: [
    { required: true, message: '记忆内容不能为空', trigger: 'blur' },
    { max: 2000, message: '记忆内容不能超过 2000 个字符', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  formData.value = { id, content: '' }
  formRef.value?.resetFields()
  formLoading.value = true
  try {
    const data = await getMemory(id)
    // 打开前已被删除
    if (!data) {
      message.warning('该记忆不存在或已被删除')
      dialogVisible.value = false
      return
    }
    formData.value = { id: data.id, content: data.content }
  } finally {
    formLoading.value = false
  }
}

const emit = defineEmits<{ success: [] }>()
/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) return
  await formRef.value.validate()
  // 提交请求：只提交正文，归属与归档进度由服务端维护
  formLoading.value = true
  try {
    await updateMemory(formData.value)
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="修改长期记忆" v-model="dialogVisible" width="1000px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="80px"
      v-loading="formLoading"
    >
      <el-form-item label="记忆内容" prop="content">
        <el-input
          v-model="formData.content"
          type="textarea"
          :rows="20"
          maxlength="2000"
          show-word-limit
          placeholder="请输入记忆内容"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
