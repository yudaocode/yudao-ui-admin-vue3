<!-- 学分调整表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsCreditRecordCreateReqVO } from '@/api/lms/study/credit-record'

import { createCreditRecord } from '@/api/lms/study/credit-record'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'LmsCreditForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<LmsCreditRecordCreateReqVO> = {
  userId: undefined,
  credit: undefined,
  creditYear: undefined,
  remark: ''
}
const formData = ref<Partial<LmsCreditRecordCreateReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  userId: [{ required: true, message: '学员不能为空', trigger: 'change' }],
  credit: [
    { required: true, message: '学分不能为空', trigger: 'blur' },
    {
      validator: (_rule, value, callback) =>
        callback(value === 0 ? new Error('学分不能为 0') : undefined),
      trigger: 'blur'
    }
  ],
  creditYear: [{ required: true, message: '归属年度不能为空', trigger: 'blur' }],
  remark: [{ required: true, whitespace: true, message: '调整说明不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open() {
  resetForm()
  dialogVisible.value = true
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
    await createCreditRecord(formData.value as LmsCreditRecordCreateReqVO)
    message.success('调整成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单，归属年度默认为当前年度 */
function resetForm() {
  formData.value = { ...defaultData, creditYear: new Date().getFullYear() }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="调整学分" width="520">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="学员" prop="userId">
        <UserSelect v-model="formData.userId" class="!w-full" placeholder="请选择学员" />
      </ElFormItem>
      <ElFormItem label="学分" prop="credit">
        <ElInputNumber
          v-model="formData.credit"
          :max="999"
          :min="-999"
          :precision="2"
          class="!w-full"
          controls-position="right"
          placeholder="正数为增加，负数为扣减"
        />
      </ElFormItem>
      <ElFormItem label="归属年度" prop="creditYear">
        <ElInputNumber
          v-model="formData.creditYear"
          :max="2100"
          :min="2000"
          :precision="0"
          class="!w-full"
          controls-position="right"
        />
      </ElFormItem>
      <ElFormItem label="调整说明" prop="remark">
        <ElInput
          v-model="formData.remark"
          :rows="3"
          maxlength="255"
          placeholder="请输入调整说明"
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
