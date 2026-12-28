<!-- 填写原因并提交的通用弹窗，用于退班、撤销和核销 -->
<script lang="ts" setup>
// TODO @AI：这种不要抽象，每个模块自己写噢；
import type { FormInstance } from 'element-plus'

defineOptions({ name: 'LmsReasonForm' })

const props = withDefaults(
  defineProps<{
    title: string // 弹窗标题
    label?: string // 原因字段名称
    maxlength?: number // 原因最大长度
    tip?: string // 操作影响说明
  }>(),
  {
    label: '原因',
    maxlength: 200,
    tip: undefined
  }
)
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const formData = reactive({ reason: '' })
const formRules = computed(() => ({
  reason: [{ required: true, whitespace: true, message: `${props.label}不能为空`, trigger: 'blur' }]
}))
let submitApi: ((reason: string) => Promise<unknown>) | undefined // 打开弹窗时传入的提交请求

/** 打开弹窗 */
function open(api: (reason: string) => Promise<unknown>) {
  resetForm()
  submitApi = api
  dialogVisible.value = true
}

/** 重置表单 */
function resetForm() {
  formData.reason = ''
  formRef.value?.clearValidate()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid || !submitApi) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    await submitApi(formData.reason)
    message.success('操作成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="520">
    <ElAlert v-if="tip" :closable="false" :title="tip" class="!mb-16px" show-icon type="warning" />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
      @submit.prevent
    >
      <ElFormItem :label="label" prop="reason">
        <ElInput
          v-model="formData.reason"
          :maxlength="maxlength"
          :placeholder="`请输入${label}`"
          :rows="4"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
