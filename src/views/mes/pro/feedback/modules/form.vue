<!-- 生产报工新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesProFeedbackSaveReqVO } from '@/api/mes/pro/feedback'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  approveFeedback,
  createFeedback,
  getFeedback,
  rejectFeedback,
  submitFeedback,
  updateFeedback
} from '@/api/mes/pro/feedback'
import { getRouteProcessByRouteAndProcess } from '@/api/mes/pro/route/process'
import { getCurrentUserId } from '@/utils/auth'
import {
  DICT_TYPE,
  MesAutoCodeRuleCode,
  MesProFeedbackStatusEnum,
  MesProTaskStatusEnum,
  MesProWorkOrderStatusEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { MdWorkstationSelect } from '@/views/mes/md/workstation/components'
import { ProTaskSelect } from '@/views/mes/pro/task/components'
import { ProWorkOrderSelect } from '@/views/mes/pro/work-order/components'
import { UserDialogSelect } from '@/views/system/user/components'

import ItemConsumeList from './item-consume-list.vue'
import ProductProduceList from './product-produce-list.vue'

defineOptions({ name: 'FeedbackForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / submit / approve / detail
const isEditable = computed(() => ['create', 'update', 'submit'].includes(formType.value))
const isDetail = computed(() => ['detail', 'approve'].includes(formType.value))
const isHeaderReadonly = computed(() => ['submit', 'detail', 'approve'].includes(formType.value))
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增生产报工',
    update: '编辑生产报工',
    submit: '提交生产报工',
    approve: '审批生产报工',
    detail: '生产报工详情'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const defaultData: Record<string, any> = {
  id: undefined,
  code: undefined,
  type: undefined,
  workstationId: undefined,
  routeId: undefined,
  processId: undefined,
  workOrderId: undefined,
  taskId: undefined,
  itemId: undefined,
  expireDate: undefined,
  feedbackQuantity: 0,
  qualifiedQuantity: 0,
  unqualifiedQuantity: 0,
  uncheckQuantity: 0,
  laborScrapQuantity: 0,
  materialScrapQuantity: 0,
  otherScrapQuantity: 0,
  feedbackUserId: undefined,
  feedbackTime: undefined,
  approveUserId: undefined,
  status: undefined,
  remark: undefined
}
const formData = ref<Record<string, any>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '报工单号不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '报工类型不能为空', trigger: 'change' }],
  workOrderId: [{ required: true, message: '生产工单不能为空', trigger: 'change' }],
  taskId: [{ required: true, message: '生产任务不能为空', trigger: 'change' }],
  workstationId: [{ required: true, message: '工作站不能为空', trigger: 'change' }],
  feedbackQuantity: [{ required: true, message: '报工数量不能为空', trigger: 'blur' }],
  feedbackUserId: [{ required: true, message: '报工人不能为空', trigger: 'change' }],
  feedbackTime: [{ required: true, message: '报工时间不能为空', trigger: 'change' }],
  approveUserId: [{ required: true, message: '审核人不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查
const checkFlag = ref(true) // 是否需要检验（默认 true，未选任务时只展示报工数量）
const productInfo = ref({
  itemCode: '',
  itemName: '',
  unitMeasureName: '',
  itemSpecification: ''
}) // 产品信息展示（只读）

/** 生成报工单编号 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.PRO_FEEDBACK_CODE)
}

/** 加载工序的 checkFlag */
async function loadCheckFlag(routeId?: number, processId?: number) {
  if (!routeId || !processId) {
    checkFlag.value = true
    return
  }
  try {
    const routeProcess = await getRouteProcessByRouteAndProcess(routeId, processId)
    checkFlag.value = routeProcess?.checkFlag ?? false
  } catch {
    checkFlag.value = true
  }
}

/** 工单变更：清空任务相关字段 */
function handleWorkOrderChange() {
  formData.value.taskId = undefined
  formData.value.routeId = undefined
  formData.value.processId = undefined
  formData.value.workstationId = undefined
  formData.value.itemId = undefined
  checkFlag.value = true
  productInfo.value = { itemCode: '', itemName: '', unitMeasureName: '', itemSpecification: '' }
}

/** 任务变更：自动填充关联字段 + 产品信息 */
async function handleTaskChange(task: any) {
  if (!task) {
    return
  }
  formData.value.routeId = task.routeId
  formData.value.processId = task.processId
  formData.value.workstationId = task.workstationId
  formData.value.itemId = task.itemId
  // 填充产品信息展示
  productInfo.value = {
    itemCode: task.itemCode || '',
    itemName: task.itemName || '',
    unitMeasureName: task.unitMeasureName || '',
    itemSpecification: task.itemSpecification || ''
  }
  await loadCheckFlag(task.routeId, task.processId)
}

/** 合格品/不良品变更：自动计算报工数量 = 合格 + 不良 */
function handleQuantityChanged() {
  formData.value.feedbackQuantity =
    (formData.value.qualifiedQuantity || 0) + (formData.value.unqualifiedQuantity || 0)
}

/** 废品明细变更：自动计算不良品数量 = 工废 + 料废 + 其他 */
function handleScrapChanged() {
  formData.value.unqualifiedQuantity =
    (formData.value.laborScrapQuantity || 0) +
    (formData.value.materialScrapQuantity || 0) +
    (formData.value.otherScrapQuantity || 0)
  handleQuantityChanged()
}

/** 对齐数量：提交前根据 checkFlag 设置待检/合格/不良数量 */
function alignQuantity(data: MesProFeedbackSaveReqVO) {
  if (checkFlag.value) {
    // 质检工序：报工数量即待检数量，合格/不良/废品归零
    data.uncheckQuantity = data.feedbackQuantity
    data.qualifiedQuantity = 0
    data.unqualifiedQuantity = 0
    data.laborScrapQuantity = 0
    data.materialScrapQuantity = 0
    data.otherScrapQuantity = 0
  } else {
    // 非质检工序：报工数量 = 合格 + 不良，待检归零
    data.feedbackQuantity = (data.qualifiedQuantity || 0) + (data.unqualifiedQuantity || 0)
    data.uncheckQuantity = 0
  }
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/提交/审批/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getFeedback(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data as any
      await loadCheckFlag(data.routeId, data.processId)
      // 填充产品信息展示
      productInfo.value = {
        itemCode: data.itemCode || '',
        itemName: data.itemName || '',
        unitMeasureName: data.unitMeasureName || '',
        itemSpecification: data.itemSpecification || ''
      }
    } finally {
      formLoading.value = false
    }
  } else {
    // 创建模式：默认报工人为当前用户，报工时间为当前时间
    formData.value.feedbackUserId = getCurrentUserId()
    formData.value.feedbackTime = new Date()
    // 自动生成报工单号
    await generateCode()
  }
  // 保存原始数据快照
  originalFormData.value = JSON.stringify(formData.value)
}

/** 提交表单（保存 create/update） */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesProFeedbackSaveReqVO
    alignQuantity(data)
    if (formType.value === 'create') {
      const res = await createFeedback(data)
      message.success(t('common.createSuccess'))
      // 创建成功后，切换为编辑模式
      formData.value.id = res
      formData.value.status = MesProFeedbackStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateFeedback(data)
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
    await message.confirm('确认提交该报工单？【提交后将不能修改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    const data = formData.value as MesProFeedbackSaveReqVO
    alignQuantity(data)
    // 1. 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      if (formType.value === 'create') {
        const res = await createFeedback(data)
        formData.value.id = res
      } else {
        await updateFeedback(data)
      }
    }
    // 2. 提交报工单
    await submitFeedback(formData.value.id!)
    message.success('报工单已提交')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 审批通过 */
async function handleApprove() {
  try {
    await message.confirm('确认审批通过该报工单？')
  } catch {
    return
  }
  formLoading.value = true
  try {
    const finished = await approveFeedback(formData.value.id!)
    if (finished) {
      message.success('报工单已审批完成')
    } else {
      message.success('报工成功，请等待质量检验完成！')
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 审批不通过（驳回） */
async function handleReject() {
  try {
    await message.confirm('确认驳回该报工单？')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await rejectFeedback(formData.value.id!)
    message.success('报工单已驳回')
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
  checkFlag.value = true
  productInfo.value = { itemCode: '', itemName: '', unitMeasureName: '', itemSpecification: '' }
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
      label-width="120px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <!-- 基本信息 -->
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="报工单号" prop="code">
            <ElInput
              v-model="formData.code"
              placeholder="请输入报工单号"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <ElButton :disabled="isHeaderReadonly" @click="generateCode"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="报工类型" prop="type">
            <ElSelect
              v-model="formData.type"
              placeholder="请选择报工类型"
              :disabled="isHeaderReadonly"
              class="!w-1/1"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_FEEDBACK_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 工单 / 任务 / 工作站 -->
      <ElRow :gutter="20">
        <ElCol :span="8">
          <ElFormItem label="生产工单" prop="workOrderId">
            <ProWorkOrderSelect
              v-model="formData.workOrderId"
              :status="MesProWorkOrderStatusEnum.CONFIRMED"
              :disabled="isHeaderReadonly"
              placeholder="请选择工单"
              @change="handleWorkOrderChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="生产任务" prop="taskId">
            <ProTaskSelect
              v-model="formData.taskId"
              :workOrderId="formData.workOrderId"
              :workstationId="formData.workstationId"
              :statuses="[MesProTaskStatusEnum.PREPARE]"
              :disabled="isHeaderReadonly || !formData.workOrderId"
              placeholder="请选择任务"
              @change="handleTaskChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="工作站" prop="workstationId">
            <MdWorkstationSelect
              v-model="formData.workstationId"
              :disabled="isHeaderReadonly"
              placeholder="请选择工作站"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 产品信息（只读展示） -->
      <ElRow :gutter="20" v-if="productInfo.itemCode">
        <ElCol :span="8">
          <ElFormItem label="产品编码">
            <ElInput :model-value="productInfo.itemCode" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="产品名称">
            <ElInput :model-value="productInfo.itemName" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="4">
          <ElFormItem label="单位" label-width="60px">
            <ElInput :model-value="productInfo.unitMeasureName" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="4">
          <ElFormItem label="规格" label-width="60px">
            <ElInput :model-value="productInfo.itemSpecification" disabled />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 数量区域 -->
      <ElDivider content-position="left">报工数量</ElDivider>
      <!-- 非质检工序：报工数量(只读自动计算) + 合格品 + 不良品 -->
      <ElRow :gutter="20" v-if="!checkFlag">
        <ElCol :span="8">
          <ElFormItem label="报工数量" prop="feedbackQuantity">
            <ElInputNumber
              v-model="formData.feedbackQuantity"
              :min="0"
              :precision="2"
              disabled
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="合格品数量" prop="qualifiedQuantity">
            <ElInputNumber
              v-model="formData.qualifiedQuantity"
              :min="0"
              :precision="2"
              class="!w-1/1"
              @change="handleQuantityChanged"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="不良品数量" prop="unqualifiedQuantity">
            <ElInputNumber
              v-model="formData.unqualifiedQuantity"
              :min="0"
              :precision="2"
              class="!w-1/1"
              @change="handleQuantityChanged"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 质检工序：只填报工数量 -->
      <ElRow :gutter="20" v-else>
        <ElCol :span="8">
          <ElFormItem label="报工数量" prop="feedbackQuantity">
            <ElInputNumber
              v-model="formData.feedbackQuantity"
              :min="0"
              :precision="2"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 废品分类（非质检工序 且 不良品>0 时展开） -->
      <ElRow :gutter="20" v-if="!checkFlag && formData.unqualifiedQuantity > 0">
        <ElCol :span="8">
          <ElFormItem label="工废数量">
            <ElInputNumber
              v-model="formData.laborScrapQuantity"
              :min="0"
              :precision="2"
              class="!w-1/1"
              @change="handleScrapChanged"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="料废数量">
            <ElInputNumber
              v-model="formData.materialScrapQuantity"
              :min="0"
              :precision="2"
              class="!w-1/1"
              @change="handleScrapChanged"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="其他废品">
            <ElInputNumber
              v-model="formData.otherScrapQuantity"
              :min="0"
              :precision="2"
              class="!w-1/1"
              @change="handleScrapChanged"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 报工人 / 报工时间 / 审核人 -->
      <ElRow :gutter="20">
        <ElCol :span="8">
          <ElFormItem label="报工人" prop="feedbackUserId">
            <UserDialogSelect
              v-model="formData.feedbackUserId"
              :disabled="isHeaderReadonly"
              placeholder="请选择报工人"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="报工时间" prop="feedbackTime">
            <ElDatePicker
              v-model="formData.feedbackTime"
              type="datetime"
              value-format="x"
              placeholder="请选择报工时间"
              :disabled="isHeaderReadonly"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="审核人" prop="approveUserId">
            <UserDialogSelect
              v-model="formData.approveUserId"
              :disabled="isHeaderReadonly"
              placeholder="请选择审核人"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 备注 -->
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" type="textarea" :rows="3" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <!-- BOM 物资消耗 / 产品产出 Tab：仅非草稿、非审批中时显示 -->
    <ElTabs
      v-if="
        formData.id &&
        formData.status !== MesProFeedbackStatusEnum.PREPARE &&
        formData.status !== MesProFeedbackStatusEnum.APPROVING
      "
      type="border-card"
      class="mt-10px"
    >
      <ElTabPane label="BOM 物资消耗">
        <ItemConsumeList :feedbackId="formData.id" />
      </ElTabPane>
      <ElTabPane label="产品产出">
        <ProductProduceList :feedbackId="formData.id" />
      </ElTabPane>
    </ElTabs>
    <template #footer>
      <ElButton v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </ElButton>
      <ElButton
        v-if="isEditable && formData.status === MesProFeedbackStatusEnum.PREPARE"
        @click="handleSubmit"
        type="warning"
        :disabled="formLoading"
      >
        提 交
      </ElButton>
      <ElButton
        v-if="formType === 'approve'"
        type="success"
        @click="handleApprove"
        :disabled="formLoading"
      >
        通 过
      </ElButton>
      <ElButton
        v-if="formType === 'approve'"
        type="danger"
        @click="handleReject"
        :disabled="formLoading"
      >
        不通过
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
