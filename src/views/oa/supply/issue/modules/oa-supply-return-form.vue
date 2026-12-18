<script setup lang="ts">
import type { OaSupplyIssueRespVO, OaSupplyReturnReqVO } from '@/api/oa/supply/issue'
import type { FormInstance, FormRules } from 'element-plus'
import { returnSupplyApplyItem } from '@/api/oa/supply/issue'

defineOptions({ name: 'OaSupplyReturnForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const message = useMessage() // 消息弹窗
const dialogVisible = ref(false) // 弹窗是否展示
const formLoading = ref(false) // 表单提交中，禁用提交按钮
const item = ref<OaSupplyIssueRespVO>({}) // 申请明细
const formData = ref<Partial<OaSupplyReturnReqVO>>({}) // 表单数据
const formRules = reactive<FormRules>({
  quantity: [{ required: true, message: '归还数量不能为空', trigger: 'blur' }]
}) // 表单校验
const formRef = ref<FormInstance>() // 表单引用

/** 打开弹窗 */
function open(row: OaSupplyIssueRespVO) {
  dialogVisible.value = true
  resetForm()
  // 设置当前归还明细，默认归还剩余数量
  item.value = row
  formData.value.id = row.id
  formData.value.quantity = (row.issuedQuantity || 0) - (row.returnedQuantity || 0)
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate()
  if (!valid) {
    return
  }
  const { id, quantity, returnRemark } = formData.value
  if (id === undefined || quantity === undefined) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    await returnSupplyApplyItem({ id, quantity, returnRemark })
    message.success('归还确认成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  item.value = {}
  formData.value = {
    id: undefined,
    quantity: undefined,
    returnRemark: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="'归还确认 - ' + (item.itemName || '')" width="550px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="物品名称">
        <el-input :model-value="item.itemName" disabled />
      </el-form-item>
      <el-form-item label="实发数量">
        <el-input-number :model-value="item.issuedQuantity" disabled class="!w-full" />
      </el-form-item>
      <el-form-item label="已归还数量">
        <el-input-number :model-value="item.returnedQuantity" disabled class="!w-full" />
      </el-form-item>
      <el-form-item label="本次归还" prop="quantity">
        <el-input-number
          v-model="formData.quantity"
          placeholder="请输入归还数量"
          class="!w-full"
          :min="1"
          :precision="0"
          :max="(item.issuedQuantity || 0) - (item.returnedQuantity || 0)"
        />
      </el-form-item>
      <el-form-item label="归还备注" prop="returnRemark">
        <el-input
          v-model="formData.returnRemark"
          placeholder="请输入归还备注"
          type="textarea"
          :rows="3"
          maxlength="500"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" :disabled="formLoading" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
