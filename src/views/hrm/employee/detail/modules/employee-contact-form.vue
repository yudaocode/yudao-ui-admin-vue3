<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmEmployeeContactRespVO } from '@/api/hrm/employee/contact'
import { createEmployeeContact, updateEmployeeContact } from '@/api/hrm/employee/contact'

defineOptions({ name: 'HrmEmployeeContactForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const message = useMessage() // 消息弹窗
const { t } = useI18n()

const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 表单的加载中
const formData = ref<Partial<HrmEmployeeContactRespVO>>({}) // 表单数据
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '联系人不能为空', trigger: 'blur' }]
}) // 表单校验规则
const formRef = ref<FormInstance>() // 表单 Ref
const dialogTitle = computed(() => (formData.value.id ? '修改联系人' : '新增联系人')) // 弹窗的标题

/** 打开弹窗 */
function open(employeeId: number, row?: HrmEmployeeContactRespVO) {
  dialogVisible.value = true
  resetForm()
  // 设置表单数据
  formData.value = {
    ...formData.value,
    employeeId,
    ...row
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (formData.value.id) {
      await updateEmployeeContact(formData.value)
    } else {
      await createEmployeeContact(formData.value)
    }
    message.success(t('common.saveSuccess'))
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
    sort: 1
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="680px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="112px"
    >
      <ElFormItem label="联系人" prop="name">
        <ElInput v-model="formData.name" :maxlength="64" placeholder="请输入联系人" />
      </ElFormItem>
      <ElFormItem label="关系">
        <ElInput v-model="formData.relation" :maxlength="64" placeholder="请输入关系" />
      </ElFormItem>
      <ElFormItem label="电话">
        <ElInput v-model="formData.phone" :maxlength="40" placeholder="请输入电话" />
      </ElFormItem>
      <ElFormItem label="工作单位">
        <ElInput v-model="formData.workUnit" :maxlength="128" placeholder="请输入工作单位" />
      </ElFormItem>
      <ElFormItem label="职务">
        <ElInput v-model="formData.postName" :maxlength="128" placeholder="请输入职务" />
      </ElFormItem>
      <ElFormItem label="地址">
        <ElInput v-model="formData.address" :maxlength="255" placeholder="请输入地址" />
      </ElFormItem>
      <ElFormItem label="排序">
        <ElInputNumber v-model="formData.sort" :min="0" class="!w-1/1" placeholder="请输入排序" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :loading="formLoading" @click="submitForm">保存</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
