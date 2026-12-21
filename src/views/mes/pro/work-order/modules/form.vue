<!-- 生产工单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesProWorkOrderRespVO, MesProWorkOrderSaveReqVO } from '@/api/mes/pro/work-order'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  confirmWorkOrder,
  createWorkOrder,
  finishWorkOrder,
  getWorkOrder,
  updateWorkOrder
} from '@/api/mes/pro/work-order'
import {
  DICT_TYPE,
  MesProWorkOrderSourceTypeEnum,
  MesProWorkOrderTypeEnum,
  MesProWorkOrderStatusEnum,
  MesAutoCodeRuleCode,
  BarcodeBizTypeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

import WorkOrderBomList from './bom-list.vue'
import WorkOrderItemList from './item-list.vue'

defineOptions({ name: 'WorkOrderForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / confirm / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isConfirm = computed(() => formType.value === 'confirm')
const isFinish = computed(() => formType.value === 'finish')
const isDetail = computed(() => ['detail', 'confirm', 'finish'].includes(formType.value))
const isHeaderReadonly = computed(() => ['confirm', 'finish', 'detail'].includes(formType.value))
const title = computed(() => {
  if (['create', 'update'].includes(formType.value) && formData.value.parentId) {
    return formType.value === 'create' ? '新增子工单' : '编辑子工单'
  }
  const titles: Record<string, string> = {
    create: '新增工单',
    update: '编辑工单',
    confirm: '确认工单',
    finish: '完成工单',
    detail: '工单详情'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const activeTab = ref('bom')
const defaultData: Partial<MesProWorkOrderRespVO> = {
  id: undefined,
  parentId: undefined,
  code: undefined,
  name: undefined,
  type: undefined,
  orderSourceType: undefined,
  orderSourceCode: undefined,
  productId: undefined,
  quantity: undefined,
  clientId: undefined,
  vendorId: undefined,
  batchCode: undefined,
  requestDate: undefined,
  status: undefined,
  remark: undefined
}
const formData = ref<Partial<MesProWorkOrderRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '工单编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '工单名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '工单类型不能为空', trigger: 'change' }],
  orderSourceType: [{ required: true, message: '工单来源不能为空', trigger: 'change' }],
  productId: [{ required: true, message: '产品不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '工单数量不能为空', trigger: 'blur' }],
  requestDate: [{ required: true, message: '需求日期不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 查看条码 */
function handleBarcode() {
  barcodeDetailRef.value?.openByBusiness(
    formData.value.id!,
    BarcodeBizTypeEnum.WORKORDER,
    formData.value.code,
    formData.value.name
  )
}

/** 生成工单编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.PRO_WORK_ORDER_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number, parentRow?: any) {
  dialogVisible.value = true
  formType.value = type
  activeTab.value = 'bom'
  resetForm()
  // 修改/确认/完成/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getWorkOrder(id)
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
  // 新增子工单时，预填父工单信息
  if (parentRow) {
    formData.value.parentId = parentRow.id
    formData.value.type = parentRow.type
    formData.value.orderSourceType = parentRow.orderSourceType
    formData.value.orderSourceCode = parentRow.orderSourceCode
    formData.value.clientId = parentRow.clientId
    formData.value.vendorId = parentRow.vendorId
    formData.value.requestDate = parentRow.requestDate
  }
  // 保存原始数据快照
  originalFormData.value = JSON.stringify(formData.value)
}

/** 从 BOM 行生成子工单 */
function handleGenerateWorkOrder(bomRow: any) {
  const currentWorkOrder = { ...formData.value }
  resetForm()
  formType.value = 'create'
  activeTab.value = 'bom'
  // 预填父工单信息 + BOM 物料作为产品
  formData.value.parentId = currentWorkOrder.id
  formData.value.type = currentWorkOrder.type
  formData.value.orderSourceType = currentWorkOrder.orderSourceType
  formData.value.orderSourceCode = currentWorkOrder.orderSourceCode
  formData.value.clientId = currentWorkOrder.clientId
  formData.value.vendorId = currentWorkOrder.vendorId
  formData.value.requestDate = currentWorkOrder.requestDate
  formData.value.productId = bomRow.itemId
  formData.value.quantity = bomRow.quantity
  formData.value.name = `${bomRow.itemName}【${bomRow.quantity}】${bomRow.unitMeasureName || ''}`
  message.info('已从 BOM 物料预填子工单，请补充工单编码等信息后保存')
}

/** 工单来源变更：非客户订单时清空来源单据编号和客户 */
watch(
  () => formData.value.orderSourceType,
  (val) => {
    if (val !== MesProWorkOrderSourceTypeEnum.ORDER) {
      formData.value.orderSourceCode = undefined
      formData.value.clientId = undefined
    }
  }
)

/** 工单类型变更：非代工/采购时清空供应商 */
watch(
  () => formData.value.type,
  (val) => {
    if (val !== MesProWorkOrderTypeEnum.OUTSOURCE && val !== MesProWorkOrderTypeEnum.PURCHASE) {
      formData.value.vendorId = undefined
    }
  }
)

/** 保存表单（create/update 模式） */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesProWorkOrderSaveReqVO
    if (formType.value === 'create') {
      const res = await createWorkOrder(data)
      message.success('新增成功')
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formData.value.status = MesProWorkOrderStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateWorkOrder(data)
      message.success('修改成功')
    }
    // 更新快照
    originalFormData.value = JSON.stringify(formData.value)
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 确认工单：表单修改过则先保存，再确认 */
async function handleConfirm() {
  if (isEditable.value) {
    // 校验表单
    const valid = await formRef.value?.validate(() => undefined)
    if (!valid) {
      return
    }
  }
  try {
    await message.confirm('确认要完成工单编制吗？确认后将不能更改。')
    formLoading.value = true
    // 1. 编辑模式下，表单有修改时先保存
    if (isEditable.value && JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesProWorkOrderSaveReqVO
      await updateWorkOrder(data)
    }
    // 2. 确认工单
    await confirmWorkOrder(formData.value.id!)
    message.success('工单已确认')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } catch {
  } finally {
    formLoading.value = false
  }
}

/** 完成工单 */
async function handleFinish() {
  try {
    await message.confirm('确认要完成该工单吗？')
    formLoading.value = true
    await finishWorkOrder(formData.value.id!)
    message.success('工单已完成')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } catch {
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
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <el-row>
        <el-col :span="24">
          <el-form-item label="工单编码" prop="code">
            <el-input
              v-model="formData.code"
              placeholder="请输入工单编码"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <el-button @click="generateCode" :disabled="isHeaderReadonly"> 生成 </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="工单名称" prop="name">
            <el-input
              v-model="formData.name"
              placeholder="请输入工单名称"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="工单来源" prop="orderSourceType">
            <el-select
              v-model="formData.orderSourceType"
              placeholder="请选择工单来源"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            >
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_WORK_ORDER_SOURCE_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8" v-if="formData.orderSourceType === MesProWorkOrderSourceTypeEnum.ORDER">
          <el-form-item label="来源单据编号" prop="orderSourceCode">
            <el-input
              v-model="formData.orderSourceCode"
              placeholder="请输入来源单据编号"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="工单类型" prop="type">
            <el-select
              v-model="formData.type"
              placeholder="请选择工单类型"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            >
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_WORK_ORDER_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="产品" prop="productId">
            <MdItemSelect v-model="formData.productId" :disabled="isHeaderReadonly" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="工单数量" prop="quantity">
            <el-input-number
              v-model="formData.quantity"
              :min="1"
              :precision="2"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8" v-if="formData.orderSourceType === MesProWorkOrderSourceTypeEnum.ORDER">
          <el-form-item label="客户" prop="clientId">
            <MdClientSelect v-model="formData.clientId" :disabled="isHeaderReadonly" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col
          :span="8"
          v-if="
            formData.type === MesProWorkOrderTypeEnum.OUTSOURCE ||
            formData.type === MesProWorkOrderTypeEnum.PURCHASE
          "
        >
          <el-form-item label="供应商" prop="vendorId">
            <MdVendorSelect v-model="formData.vendorId" :disabled="isHeaderReadonly" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="批次号" prop="batchCode">
            <el-input
              v-model="formData.batchCode"
              placeholder="请输入批次号"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="需求日期" prop="requestDate">
            <el-date-picker
              v-model="formData.requestDate"
              type="date"
              placeholder="请选择需求日期"
              value-format="x"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8" v-if="formType !== 'create'">
          <el-form-item label="工单状态" prop="status">
            <DictTag :type="DICT_TYPE.MES_PRO_WORK_ORDER_STATUS" :value="formData.status ?? ''" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input
              type="textarea"
              v-model="formData.remark"
              placeholder="请输入备注"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <!-- BOM / 物料需求 Tab：非新建模式时显示 -->
    <template v-if="formData.id">
      <el-tabs v-model="activeTab" class="mt-15px">
        <el-tab-pane label="工单 BOM" name="bom">
          <WorkOrderBomList
            :work-order-id="formData.id"
            :work-order="formData"
            :form-type="formType"
            @generate-work-order="handleGenerateWorkOrder"
          />
        </el-tab-pane>
        <el-tab-pane label="物料需求" name="item">
          <WorkOrderItemList :work-order-id="formData.id" />
        </el-tab-pane>
      </el-tabs>
    </template>
    <template #footer>
      <el-button v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </el-button>
      <el-button
        v-if="isEditable && formData.status === MesProWorkOrderStatusEnum.PREPARE"
        @click="handleConfirm"
        type="warning"
        :disabled="formLoading"
      >
        确 认
      </el-button>
      <el-button v-if="isConfirm" @click="handleConfirm" type="warning" :disabled="formLoading">
        确 认
      </el-button>
      <el-button v-if="isFinish" @click="handleFinish" type="success" :disabled="formLoading">
        完 成
      </el-button>
      <el-button
        v-if="formType === 'detail' && formData.id"
        type="primary"
        plain
        @click="handleBarcode"
      >
        查看条码
      </el-button>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
  <!-- 条码详情弹窗（详情模式下展示） -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
