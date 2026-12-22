<!-- 设备点检记录新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesDvCheckRecordRespVO } from '@/api/mes/dv/check-record'

import {
  createCheckRecord,
  getCheckRecord,
  submitCheckRecord,
  updateCheckRecord
} from '@/api/mes/dv/check-record'
import { DvCheckPlanSelect } from '@/views/mes/dv/checkplan/components'
import { DvMachinerySelect } from '@/views/mes/dv/machinery/components'
import {
  MesDvCheckPlanStatusEnum,
  MesDvCheckRecordStatusEnum,
  MesDvSubjectTypeEnum
} from '@/utils/constants'
import { UserDialogSelect } from '@/views/system/user/components'

import CheckRecordLineList from './line-list.vue'

defineOptions({ name: 'CheckRecordForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isDetail = computed(() => formType.value === 'detail')
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增点检记录',
    update: '编辑点检记录',
    detail: '点检记录详情'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const defaultData: Partial<MesDvCheckRecordRespVO> = {
  id: undefined,
  planId: undefined,
  machineryId: undefined,
  checkTime: undefined,
  userId: undefined,
  status: undefined,
  remark: ''
}
const formData = ref<Partial<MesDvCheckRecordRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  machineryId: [{ required: true, message: '设备不能为空', trigger: 'blur' }],
  checkTime: [{ required: true, message: '点检时间不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getCheckRecord(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  // 保存原始数据快照
  originalFormData.value = JSON.stringify(formData.value)
}

/** 提交表单（create/update 模式） */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as any
    if (formType.value === 'create') {
      const res = await createCheckRecord(data)
      message.success(t('common.createSuccess'))
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formData.value.status = MesDvCheckRecordStatusEnum.DRAFT
      formType.value = 'update'
    } else {
      await updateCheckRecord(data)
      message.success(t('common.updateSuccess'))
    }
    // 更新快照
    originalFormData.value = JSON.stringify(formData.value)
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 提交操作：表单修改过则先保存，再提交 */
async function handleSubmit() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  try {
    await message.confirm('确认提交该点检记录？【提交后将不能修改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    // 1. 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as any
      await updateCheckRecord(data)
    }
    // 2. 提交记录
    await submitCheckRecord(formData.value.id!)
    message.success('提交成功')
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
  <Dialog :title="title" v-model="dialogVisible" width="900px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      :disabled="isDetail"
    >
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="设备" prop="machineryId">
            <DvMachinerySelect v-model="formData.machineryId" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="点检计划" prop="planId">
            <DvCheckPlanSelect
              v-model="formData.planId"
              :type="MesDvSubjectTypeEnum.CHECK"
              :status="MesDvCheckPlanStatusEnum.ENABLED"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="点检人" prop="userId">
            <UserDialogSelect v-model="formData.userId" placeholder="请选择点检人" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="点检时间" prop="checkTime">
            <ElDatePicker
              v-model="formData.checkTime"
              type="datetime"
              value-format="x"
              placeholder="选择点检时间"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <!-- 编辑时展示点检项目明细 -->
    <template v-if="formData.id">
      <ElDivider content-position="center">点检项目明细</ElDivider>
      <CheckRecordLineList :record-id="formData.id" :disabled="isDetail" />
    </template>
    <template #footer>
      <ElButton v-if="isEditable" :disabled="formLoading" type="primary" @click="submitForm">
        保 存
      </ElButton>
      <ElButton
        v-if="isEditable && formData.status === MesDvCheckRecordStatusEnum.DRAFT"
        :disabled="formLoading"
        type="warning"
        @click="handleSubmit"
      >
        提 交
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
