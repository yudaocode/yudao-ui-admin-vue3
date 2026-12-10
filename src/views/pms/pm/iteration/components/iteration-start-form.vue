<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsIterationRespVO } from '@/api/pms/pm/iteration'

import { startIteration } from '@/api/pms/pm/iteration'

defineOptions({ name: 'PmsIterationStartForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const iterationId = ref(0)
const formData = ref<{ timeRange: string[] }>({ timeRange: [] })
const formRules = reactive<FormRules<{ timeRange: string[] }>>({
  timeRange: [{ required: true, message: '迭代周期不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(iteration: PmsIterationRespVO) {
  if (!iteration.id) return
  dialogVisible.value = true
  iterationId.value = iteration.id
  resetForm()
  formData.value.timeRange =
    iteration.startTime && iteration.endTime
      ? [String(iteration.startTime), String(iteration.endTime)]
      : []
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
    await startIteration({
      id: iterationId.value,
      startTime: Number(formData.value.timeRange[0]),
      endTime: Number(formData.value.timeRange[1])
    })
    message.success('迭代已开始')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { timeRange: [] }
  formRef.value?.resetFields()
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="开始迭代" width="520px">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="92px">
      <el-form-item label="迭代周期" prop="timeRange">
        <el-date-picker
          v-model="formData.timeRange"
          class="!w-100%"
          end-placeholder="结束时间"
          range-separator="至"
          start-placeholder="开始时间"
          type="datetimerange"
          value-format="x"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
