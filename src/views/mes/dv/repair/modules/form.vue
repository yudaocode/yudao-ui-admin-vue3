<!-- 维修工单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesDvRepairRespVO } from '@/api/mes/dv/repair'

import {
  confirmRepair,
  createRepair,
  finishRepair,
  getRepair,
  submitRepair,
  updateRepair
} from '@/api/mes/dv/repair'
import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  DICT_TYPE,
  MesAutoCodeRuleCode,
  MesDvRepairResultEnum,
  MesDvRepairStatusEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { DvMachinerySelect } from '@/views/mes/dv/machinery/components'
import { UserDialogSelect } from '@/views/system/user/components'

import RepairLineList from './line-list.vue'

defineOptions({ name: 'RepairForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()
const dialogVisible = ref(false)
const formType = ref<string>('create') // 表单类型：create / update / confirm / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isConfirm = computed(() => formType.value === 'confirm') // 是否为完成维修模式
const isFinish = computed(() => formType.value === 'finish') // 是否为验收模式
const isDetail = computed(() => formType.value === 'detail') // 是否为详情模式（仅 detail 全局只读）
const isHeaderReadonly = computed(() => ['confirm', 'finish', 'detail'].includes(formType.value))
const showFinishFields = computed(() => {
  const status = formData.value.status
  if (status == null) {
    return false
  }
  return status >= MesDvRepairStatusEnum.CONFIRMED
}) // 维修中(1)及之后显示
const showConfirmFields = computed(() => {
  const status = formData.value.status
  if (status == null) {
    return false
  }
  return status >= MesDvRepairStatusEnum.APPROVING
}) // 待验收(2)及之后显示
const showDetailFields = computed(() => {
  const status = formData.value.status
  if (status == null) {
    return false
  }
  return status >= MesDvRepairStatusEnum.FINISHED
}) // 已确认(4)及之后显示
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增维修工单',
    update: '编辑维修工单',
    confirm: '完成维修',
    finish: '验收',
    detail: '维修工单详情'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const defaultData: Partial<MesDvRepairRespVO> = {
  id: undefined,
  code: '',
  name: '',
  machineryId: undefined,
  requireDate: undefined,
  finishDate: undefined,
  confirmDate: undefined,
  result: undefined,
  acceptedUserId: undefined,
  confirmUserId: undefined,
  status: undefined,
  remark: ''
}
const formData = ref<Partial<MesDvRepairRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '维修单编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '维修单名称不能为空', trigger: 'blur' }],
  machineryId: [{ required: true, message: '设备不能为空', trigger: 'blur' }],
  requireDate: [{ required: true, message: '报修日期不能为空', trigger: 'blur' }],
  finishDate: [{ required: true, message: '维修完成日期不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成维修单编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.DV_REPAIR_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/完成维修/验收/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getRepair(id)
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
      const res = await createRepair(data)
      message.success(t('common.createSuccess'))
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formData.value.status = MesDvRepairStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateRepair(data)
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

/** 提交操作：表单修改过则先保存，再提交（草稿→维修中） */
async function handleSubmit() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  try {
    await message.confirm('确认提交该维修工单？【提交后将不能修改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    // 1. 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as any
      await updateRepair(data)
    }
    // 2. 提交维修工单
    await submitRepair(formData.value.id!)
    message.success('提交成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 确认维修完成（维修中→待验收） */
async function handleConfirm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  try {
    await message.confirm('确认完成维修？完成后将进入待验收状态')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await confirmRepair({
      id: formData.value.id!,
      finishDate: formData.value.finishDate!
    })
    message.success(t('common.operationSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 完成验收（待验收→已确认） */
async function handleFinish(result: number) {
  const label = result === MesDvRepairResultEnum.PASS ? '通过' : '不通过'
  try {
    await message.confirm(`确认验收${label}该维修工单？`)
  } catch {
    return
  }
  formLoading.value = true
  try {
    await finishRepair(formData.value.id!, result)
    message.success(`验收${label}`)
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
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      :disabled="isDetail"
    >
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="维修单编码" prop="code">
            <ElInput
              v-model="formData.code"
              placeholder="请输入维修单编码"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <ElButton @click="generateCode" :disabled="isHeaderReadonly"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="维修单名称" prop="name">
            <ElInput
              v-model="formData.name"
              placeholder="请输入维修单名称"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="设备" prop="machineryId">
            <DvMachinerySelect v-model="formData.machineryId" :disabled="isHeaderReadonly" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="报修日期" prop="requireDate">
            <ElDatePicker
              v-model="formData.requireDate"
              type="datetime"
              value-format="x"
              placeholder="选择报修日期"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8" v-if="showFinishFields">
          <ElFormItem label="维修完成日期" prop="finishDate">
            <ElDatePicker
              v-model="formData.finishDate"
              type="datetime"
              value-format="x"
              placeholder="选择完成日期"
              :disabled="!isConfirm"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8" v-if="showConfirmFields">
          <ElFormItem label="维修人" prop="acceptedUserId">
            <UserDialogSelect
              v-model="formData.acceptedUserId"
              placeholder="请选择维修人"
              disabled
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8" v-if="showDetailFields">
          <ElFormItem label="维修结果" prop="result">
            <ElSelect v-model="formData.result" placeholder="请选择维修结果" clearable disabled>
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_REPAIR_RESULT)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8" v-if="showDetailFields">
          <ElFormItem label="验收日期" prop="confirmDate">
            <ElDatePicker
              v-model="formData.confirmDate"
              type="datetime"
              value-format="x"
              placeholder="选择验收日期"
              disabled
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8" v-if="showDetailFields">
          <ElFormItem label="验收人" prop="confirmUserId">
            <UserDialogSelect
              v-model="formData.confirmUserId"
              placeholder="请选择验收人"
              disabled
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              type="textarea"
              placeholder="请输入备注"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <!-- 非新建模式展示维修项目明细 -->
    <template v-if="formData.id">
      <ElDivider content-position="center">维修项目明细</ElDivider>
      <RepairLineList :repair-id="formData.id" :disabled="isHeaderReadonly" />
    </template>
    <template #footer>
      <ElButton v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </ElButton>
      <ElButton
        v-if="isEditable && formData.status === MesDvRepairStatusEnum.PREPARE"
        @click="handleSubmit"
        type="warning"
        :disabled="formLoading"
      >
        提 交
      </ElButton>
      <ElButton v-if="isConfirm" @click="handleConfirm" type="primary" :disabled="formLoading">
        完成维修
      </ElButton>
      <ElButton
        v-if="isFinish"
        @click="handleFinish(MesDvRepairResultEnum.PASS)"
        type="success"
        :disabled="formLoading"
      >
        验 收 通 过
      </ElButton>
      <ElButton
        v-if="isFinish"
        @click="handleFinish(MesDvRepairResultEnum.FAIL)"
        type="warning"
        :disabled="formLoading"
      >
        不 通 过
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
