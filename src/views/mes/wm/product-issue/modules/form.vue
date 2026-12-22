<!-- 领料出库单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmProductIssueRespVO,
  MesWmProductIssueSaveReqVO
} from '@/api/mes/wm/product-issue'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  checkProductIssueQuantity,
  createProductIssue,
  finishProductIssue,
  getProductIssue,
  stockProductIssue,
  submitProductIssue,
  updateProductIssue
} from '@/api/mes/wm/product-issue'
import { MdWorkstationSelect } from '@/views/mes/md/workstation/components'
import { ProWorkOrderSelect } from '@/views/mes/pro/work-order/components'
import {
  MesAutoCodeRuleCode,
  MesProWorkOrderStatusEnum,
  MesWmProductIssueStatusEnum
} from '@/utils/constants'

import ProductIssueLineList from './line-list.vue'

defineOptions({ name: 'ProductIssueForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / stock / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isStock = computed(() => formType.value === 'stock') // 是否为拣货模式
const isFinish = computed(() => formType.value === 'finish') // 是否为完成出库模式
const isDetail = computed(() => ['detail', 'finish'].includes(formType.value)) // 是否为详情模式（表单禁用）
const isHeaderReadonly = computed(() => ['stock', 'detail', 'finish'].includes(formType.value))
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增领料出库单',
    update: '编辑领料出库单',
    stock: '执行拣货',
    finish: '完成领料出库',
    detail: '领料出库单详情'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const defaultData: Partial<MesWmProductIssueRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  status: undefined,
  workOrderId: undefined,
  workstationId: undefined,
  requiredTime: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmProductIssueRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '领料单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '领料单名称不能为空', trigger: 'blur' }],
  workOrderId: [{ required: true, message: '生产工单不能为空', trigger: 'change' }],
  requiredTime: [{ required: true, message: '需求时间不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成领料单编号 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_PRODUCT_ISSUE_CODE)
}

/** 打开弹窗 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/拣货/完成/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getProductIssue(id)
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

/** 保存表单（create/update 模式的保存按钮） */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as MesWmProductIssueSaveReqVO
    if (formType.value === 'create') {
      const res = await createProductIssue(data)
      message.success(t('common.createSuccess'))
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formData.value.status = MesWmProductIssueStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateProductIssue(data)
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
    await message.confirm('确认提交该领料出库单？【提交后将不能修改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    // 1. 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesWmProductIssueSaveReqVO
      await updateProductIssue(data)
    }
    // 2. 提交领料单
    await submitProductIssue(formData.value.id!)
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
  try {
    formLoading.value = true
    // 校验领料数量与拣货数量是否一致
    const quantityMatch = await checkProductIssueQuantity(formData.value.id!)
    if (!quantityMatch) {
      try {
        await message.confirm('领料数量与拣货数量不一致，确认执行拣货？')
      } catch {
        return
      }
    }
    await stockProductIssue(formData.value.id!)
    message.success('拣货成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 完成领料出库 */
async function handleFinish() {
  try {
    await message.confirm('确认完成该领料单并执行出库吗？')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await finishProductIssue(formData.value.id!)
    message.success('完成成功')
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
          <ElFormItem label="领料单编号" prop="code">
            <ElInput
              v-model="formData.code"
              placeholder="请输入领料单编号"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <ElButton @click="generateCode" :disabled="isHeaderReadonly"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="领料单名称" prop="name">
            <ElInput
              v-model="formData.name"
              placeholder="请输入领料单名称"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="需求时间" prop="requiredTime">
            <ElDatePicker
              v-model="formData.requiredTime"
              type="datetime"
              value-format="x"
              placeholder="选择需求时间"
              :disabled="isHeaderReadonly"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="生产工单" prop="workOrderId">
            <ProWorkOrderSelect
              v-model="formData.workOrderId"
              :status="MesProWorkOrderStatusEnum.CONFIRMED"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="工作站" prop="workstationId">
            <MdWorkstationSelect v-model="formData.workstationId" :disabled="isHeaderReadonly" />
          </ElFormItem>
        </ElCol>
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
    <!-- 非新建模式展示行项目信息（领料物料） -->
    <template v-if="formData.id">
      <ElDivider content-position="center">物料信息</ElDivider>
      <ProductIssueLineList :issue-id="formData.id" :form-type="formType" />
    </template>
    <template #footer>
      <ElButton v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </ElButton>
      <ElButton
        v-if="isEditable && formData.status === MesWmProductIssueStatusEnum.PREPARE"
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
        完 成
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
