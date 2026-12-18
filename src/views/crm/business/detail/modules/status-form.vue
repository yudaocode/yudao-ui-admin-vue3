<!-- 变更商机状态表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmBusinessRespVO } from '@/api/crm/business'
import type { CrmBusinessStatusStatusRespVO } from '@/api/crm/business/status'

import { updateBusinessStatus } from '@/api/crm/business'
import { DEFAULT_STATUSES, getSimpleBusinessStatusList } from '@/api/crm/business/status'

/** 表单数据：status 为下拉值，正数是商机阶段编号，负数是结束状态 */
type StatusFormData = {
  id?: number
  statusId?: number
  endStatus?: number
  status?: number
}

const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: StatusFormData = {
  id: undefined,
  statusId: undefined,
  endStatus: undefined,
  status: undefined
}
const formData = ref<StatusFormData>({ ...defaultData })
const formRules = reactive<FormRules>({
  status: [{ required: true, message: '商机阶段不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const statusList = ref<CrmBusinessStatusStatusRespVO[]>([])

/** 打开表单，回显商机当前阶段并加载该状态组的阶段 */
async function open(business: CrmBusinessRespVO) {
  dialogVisible.value = true
  resetForm()
  formData.value = {
    id: business.id,
    statusId: business.statusId,
    endStatus: business.endStatus,
    status: business.endStatus != null ? -business.endStatus : business.statusId
  }
  formLoading.value = true
  try {
    statusList.value = await getSimpleBusinessStatusList(business.statusTypeId)
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await updateBusinessStatus({
      id: formData.value.id!,
      statusId: formData.value.status! > 0 ? formData.value.status : undefined,
      endStatus: formData.value.status! < 0 ? -formData.value.status! : undefined
    })
    message.success('更新商机状态成功')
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
  <Dialog title="变更商机状态" v-model="dialogVisible" width="400">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="80px"
      v-loading="formLoading"
    >
      <el-form-item label="商机阶段" prop="status">
        <el-select v-model="formData.status" placeholder="请选择商机阶段" class="w-1/1">
          <el-option
            v-for="item in statusList"
            :key="item.id!"
            :label="item.name + '(赢单率：' + item.percent + '%)'"
            :value="item.id!"
          />
          <el-option
            v-for="item in DEFAULT_STATUSES"
            :key="item.endStatus"
            :label="item.name + '(赢单率：' + item.percent + '%)'"
            :value="-item.endStatus"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
