<!-- SN 码生成表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmSnGenerateReqVO } from '@/api/mes/wm/sn'

import { generateSnCodes } from '@/api/mes/wm/sn'
import { MdItemSelect } from '@/views/mes/md/item/components'

defineOptions({ name: 'WmSnGenerateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<MesWmSnGenerateReqVO> = {
  itemId: undefined,
  batchCode: undefined,
  workOrderId: undefined,
  count: 100
}
const formData = ref<Partial<MesWmSnGenerateReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  count: [{ required: true, message: '生成数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open() {
  dialogVisible.value = true
  resetForm()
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
    await generateSnCodes(formData.value as MesWmSnGenerateReqVO)
    message.success('生成成功')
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
  <el-dialog title="生成 SN 码" v-model="dialogVisible" width="600px">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
      <el-form-item label="物料" prop="itemId">
        <MdItemSelect v-model="formData.itemId" />
      </el-form-item>
      <el-form-item label="批次号" prop="batchCode">
        <el-input v-model="formData.batchCode" placeholder="请输入批次号" maxlength="100" />
      </el-form-item>
      <el-form-item label="生成数量" prop="count">
        <el-input-number v-model="formData.count" :min="1" :max="1000" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitForm" :loading="formLoading">确定</el-button>
    </template>
  </el-dialog>
</template>
