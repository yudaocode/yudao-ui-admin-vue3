<!-- 外协发料单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmOutsourceIssueRespVO,
  MesWmOutsourceIssueSaveReqVO
} from '@/api/mes/wm/outsource-issue'
import type { MesProWorkOrderRespVO } from '@/api/mes/pro/work-order'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  checkOutsourceIssueQuantity,
  createOutsourceIssue,
  finishOutsourceIssue,
  getOutsourceIssue,
  stockOutsourceIssue,
  submitOutsourceIssue,
  updateOutsourceIssue
} from '@/api/mes/wm/outsource-issue'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'
import { ProWorkOrderSelect } from '@/views/mes/pro/work-order/components'
import {
  MesAutoCodeRuleCode,
  MesProWorkOrderStatusEnum,
  MesProWorkOrderTypeEnum,
  MesWmOutsourceIssueStatusEnum
} from '@/utils/constants'

import OutsourceIssueLineList from './line-list.vue'

defineOptions({ name: 'OutsourceIssueForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()
const dialogVisible = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / stock / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isStock = computed(() => formType.value === 'stock') // 是否为拣货模式
const isFinish = computed(() => formType.value === 'finish') // 是否为执行领出模式
const isDetail = computed(() => ['detail', 'finish'].includes(formType.value))
const isHeaderReadonly = computed(() => ['stock', 'detail', 'finish'].includes(formType.value))
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增外协发料单',
    update: '编辑外协发料单',
    stock: '执行拣货',
    finish: '执行领出',
    detail: '外协发料单详情'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const defaultData: Partial<MesWmOutsourceIssueRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  status: undefined,
  vendorId: undefined,
  workOrderId: undefined,
  issueDate: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmOutsourceIssueRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '发料单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '发料单名称不能为空', trigger: 'blur' }],
  workOrderId: [{ required: true, message: '请选择工单', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成发料单编号 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_OUTSOURCE_ISSUE_CODE)
}

/** 工单选中回调 —— 自动回填供应商 */
function handleWorkOrderChange(workOrder: MesProWorkOrderRespVO | undefined) {
  formData.value.vendorId = workOrder?.vendorId ?? undefined
}

/** 打开弹窗 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/拣货/执行领出/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getOutsourceIssue(id)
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
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as MesWmOutsourceIssueSaveReqVO
    if (formType.value === 'create') {
      const res = await createOutsourceIssue(data)
      message.success(t('common.createSuccess'))
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formData.value.status = MesWmOutsourceIssueStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateOutsourceIssue(data)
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
    await message.confirm('确认提交该外协发料单？【提交后将不能修改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    // 1. 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesWmOutsourceIssueSaveReqVO
      await updateOutsourceIssue(data)
    }
    // 2. 提交发料单
    await submitOutsourceIssue(formData.value.id!)
    message.success('提交成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 执行拣货 */
async function handleStock() {
  // 校验发料数量与拣货数量是否一致
  const quantityMatch = await checkOutsourceIssueQuantity(formData.value.id!)
  if (!quantityMatch) {
    try {
      await message.confirm('发料数量与拣货数量不一致，确认执行拣货？')
    } catch {
      return
    }
  }
  try {
    await message.confirm('确认执行拣货？')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await stockOutsourceIssue(formData.value.id!)
    message.success('拣货成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 执行领出 */
async function handleFinish() {
  try {
    await message.confirm('确认执行领出？执行后将扣减库存，且无法撤销。')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await finishOutsourceIssue(formData.value.id!)
    message.success('领出成功')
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
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="发料单编号" prop="code">
            <ElInput
              v-model="formData.code"
              placeholder="请输入发料单编号"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <ElButton @click="generateCode" :disabled="isHeaderReadonly"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="发料单名称" prop="name">
            <ElInput
              v-model="formData.name"
              placeholder="请输入发料单名称"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="发料日期" prop="issueDate">
            <ElDatePicker
              v-model="formData.issueDate"
              type="date"
              value-format="x"
              placeholder="请选择发料日期"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="外协工单" prop="workOrderId">
            <ProWorkOrderSelect
              v-model="formData.workOrderId"
              :type="MesProWorkOrderTypeEnum.OUTSOURCE"
              :status="MesProWorkOrderStatusEnum.CONFIRMED"
              :disabled="isHeaderReadonly"
              @change="handleWorkOrderChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="供应商" prop="vendorId">
            <MdVendorSelect v-model="formData.vendorId" :disabled="isHeaderReadonly" />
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
    <!-- 非新建模式展示行项目信息（发料物料） -->
    <template v-if="formData.id">
      <ElDivider content-position="center">物料信息</ElDivider>
      <OutsourceIssueLineList :issue-id="formData.id" :form-type="formType" />
    </template>
    <template #footer>
      <ElButton v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </ElButton>
      <ElButton
        v-if="isEditable && formData.status === MesWmOutsourceIssueStatusEnum.PREPARE"
        @click="handleSubmit"
        type="warning"
        :disabled="formLoading"
      >
        提 交
      </ElButton>
      <ElButton v-if="isStock" @click="handleStock" type="primary" :disabled="formLoading">
        执行拣货
      </ElButton>
      <ElButton v-if="isFinish" @click="handleFinish" type="success" :disabled="formLoading">
        执行领出
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
