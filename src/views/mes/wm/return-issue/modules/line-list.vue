<!-- 生产退料单行列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmReturnIssueLinePageReqVO,
  MesWmReturnIssueLineRespVO,
  MesWmReturnIssueLineSaveReqVO
} from '@/api/mes/wm/return-issue/line'
import type { MesWmMaterialStockRespVO } from '@/api/mes/wm/material-stock'

import {
  createReturnIssueLine,
  deleteReturnIssueLine,
  getReturnIssueLine,
  getReturnIssueLinePage,
  updateReturnIssueLine
} from '@/api/mes/wm/return-issue/line'
import { DICT_TYPE, BarcodeBizTypeEnum } from '@/utils/constants'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { BarcodeDetail, PrinterLabel } from '@/views/mes/wm/barcode/components'
import { WmMaterialStockSelect } from '@/views/mes/wm/material-stock/components'

import ReturnIssueDetailList from './detail-list.vue'
import ReturnIssueDetailForm from './detail-form.vue'

defineOptions({ name: 'ReturnIssueLineList' })

const props = defineProps<{
  issueId: number
  formType: string
}>()

const { t } = useI18n()
const message = useMessage()

const isUpdate = computed(() => ['create', 'update'].includes(props.formType))
const isStock = computed(() => props.formType === 'stock') // 是否为入库上架模式

// ==================== 列表 ====================

const loading = ref(false)
const list = ref<MesWmReturnIssueLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmReturnIssueLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  issueId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.issueId = props.issueId
    const data = await getReturnIssueLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除生产退料单行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteReturnIssueLine(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

// ==================== 添加/编辑表单 ====================

const dialogVisible = ref(false)
const title = computed(() => `${lineFormType.value === 'update' ? '修改' : '添加'}生产退料单行`)
const lineFormType = ref('')
const formLoading = ref(false)
const quantityMax = ref<number | undefined>(undefined) // 数量上限（在库数量）
const stockInfo = ref({
  itemName: undefined as string | undefined,
  stockQuantity: undefined as number | undefined
})
const defaultData: Partial<MesWmReturnIssueLineRespVO> = {
  id: undefined,
  issueId: undefined,
  itemId: undefined,
  materialStockId: undefined,
  quantity: undefined,
  batchId: undefined,
  batchCode: undefined,
  rqcCheckFlag: false,
  remark: undefined
}
const formData = ref<Partial<MesWmReturnIssueLineRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  materialStockId: [{ required: true, message: '请选择库存记录', trigger: 'change' }],
  quantity: [{ required: true, message: '退料数量不能为空', trigger: 'blur' }],
  rqcCheckFlag: [{ required: true, message: '需要质检不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 库存选中回调 —— 自动回填物料ID/批次/数量上限 */
function handleStockChange(stock: MesWmMaterialStockRespVO | undefined) {
  if (!stock) {
    formData.value.itemId = undefined
    formData.value.batchId = undefined
    formData.value.batchCode = undefined
    formData.value.quantity = undefined
    quantityMax.value = undefined
    stockInfo.value = { itemName: undefined, stockQuantity: undefined }
    return
  }
  formData.value.itemId = stock.itemId
  formData.value.batchId = stock.batchId
  formData.value.batchCode = stock.batchCode
  formData.value.quantity = stock.quantity
  quantityMax.value = stock.quantity
  stockInfo.value = {
    itemName: stock.itemName || `物料 #${stock.itemId}`,
    stockQuantity: stock.quantity
  }
}

/** 新增或编辑生产退料单行 */
async function handleForm(id?: number) {
  dialogVisible.value = true
  lineFormType.value = id ? 'update' : 'create'
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getReturnIssueLine(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
    } finally {
      formLoading.value = false
    }
  }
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
    const data = {
      ...formData.value,
      issueId: props.issueId
    } as MesWmReturnIssueLineSaveReqVO
    if (lineFormType.value === 'update') {
      await updateReturnIssueLine(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createReturnIssueLine(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  quantityMax.value = undefined
  stockInfo.value = { itemName: undefined, stockQuantity: undefined }
  formRef.value?.resetFields()
}

// ==================== 展开行：上架明细 ====================

const detailListRefs = ref<Record<number, InstanceType<typeof ReturnIssueDetailList>>>({})

/** 缓存子组件 ref */
function setDetailListRef(lineId: number, el: any) {
  if (el) {
    detailListRefs.value[lineId] = el
  }
}

// ==================== 上架明细表单（LineList 层级持有） ====================

const detailFormRef = ref<InstanceType<typeof ReturnIssueDetailForm>>()

/** 上架：直接打开明细创建表单 */
function handlePicking(lineId: number) {
  const row = list.value.find((r) => r.id === lineId)
  openDetailForm(lineId, row?.itemId)
}

/** 打开上架明细表单 */
function openDetailForm(lineId: number, itemId?: number, detailId?: number) {
  detailFormRef.value?.open(lineId, itemId, detailId)
}

/** 明细表单提交成功后，刷新已展开行的 DetailList */
function onDetailFormSuccess(lineId: number) {
  detailListRefs.value[lineId]?.handleRefresh()
}

const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()
/** 查看物料条码 */
async function handleBarcode(row: MesWmReturnIssueLineRespVO) {
  // 退料使用物料 ID 作为业务 ID
  if (!row.itemId) {
    return
  }
  await barcodeDetailRef.value?.openByBusiness(
    row.itemId,
    BarcodeBizTypeEnum.ITEM,
    row.itemCode,
    row.itemName
  )
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <div class="overflow-hidden">
    <ElButton v-if="isUpdate" type="primary" plain @click="handleForm()" class="mb-10px">
      <Icon icon="ep:plus" class="mr-5px" /> 添加物料
    </ElButton>
    <ElTable
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      border
      :row-key="(row: any) => row.id"
    >
      <ElTableColumn type="expand">
        <template #default="scope">
          <ReturnIssueDetailList
            :ref="(el: any) => setDetailListRef(scope.row.id, el)"
            :issue-id="props.issueId"
            :line-id="scope.row.id"
            :item-id="scope.row.itemId"
            :form-type="props.formType"
            @edit-detail="
              (detailId: number) => openDetailForm(scope.row.id, scope.row.itemId, detailId)
            "
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="物料编码" align="center" prop="itemCode" min-width="120" />
      <ElTableColumn label="物料名称" align="center" prop="itemName" min-width="140" />
      <ElTableColumn label="规格型号" align="center" prop="specification" min-width="120" />
      <ElTableColumn label="单位" align="center" prop="unitMeasureName" width="80" />
      <ElTableColumn label="退料数量" align="center" prop="quantity" width="100" />
      <ElTableColumn label="批次号" align="center" prop="batchCode" min-width="120" />
      <ElTableColumn label="是否检测" align="center" prop="rqcCheckFlag" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.rqcCheckFlag" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="质量状态" align="center" prop="qualityStatus" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_QUALITY_STATUS" :value="scope.row.qualityStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        v-if="isUpdate || isStock"
        label="操作"
        align="center"
        width="200"
        fixed="right"
      >
        <template #default="scope">
          <ElButton v-if="isUpdate" link type="primary" @click="handleForm(scope.row.id)">
            编辑
          </ElButton>
          <ElButton v-if="isUpdate" link type="danger" @click="handleDelete(scope.row.id)">
            删除
          </ElButton>
          <ElButton v-if="isStock" link type="success" @click="handlePicking(scope.row.id)">
            上架
          </ElButton>
          <ElButton link type="primary" @click="handleBarcode(scope.row)"> 条码 </ElButton>
          <PrinterLabel
            v-if="isStock"
            :bizId="scope.row.batchId"
            :bizCode="scope.row.batchCode"
            :bizType="BarcodeBizTypeEnum.BATCH"
          />
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </div>

  <!-- 添加/编辑行弹窗 -->
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="库存记录" prop="materialStockId">
            <WmMaterialStockSelect
              v-model="formData.materialStockId"
              placeholder="请选择库存"
              class="!w-1/1"
              virtual-filter="only"
              @change="handleStockChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="退料数量" prop="quantity">
            <ElInputNumber
              v-model="formData.quantity"
              :precision="2"
              :min="0"
              :max="quantityMax"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="需要质检" prop="rqcCheckFlag">
            <ElSwitch v-model="formData.rqcCheckFlag" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="物料">
            <MdItemSelect v-model="formData.itemId" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="批次号">
            <ElInput :model-value="formData.batchCode" disabled placeholder="选择库存后自动带出" />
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
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>

  <!-- 上架明细添加/编辑弹窗 -->
  <ReturnIssueDetailForm
    ref="detailFormRef"
    :issue-id="props.issueId"
    @success="onDetailFormSuccess"
  />
  <!-- 条码详情弹窗 -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
