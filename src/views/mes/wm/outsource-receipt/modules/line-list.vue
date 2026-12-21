<!-- 外协入库单行列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmOutsourceReceiptLinePageReqVO,
  MesWmOutsourceReceiptLineRespVO,
  MesWmOutsourceReceiptLineSaveReqVO
} from '@/api/mes/wm/outsource-receipt/line'

import {
  createOutsourceReceiptLine,
  deleteOutsourceReceiptLine,
  getOutsourceReceiptLine,
  getOutsourceReceiptLinePage,
  updateOutsourceReceiptLine
} from '@/api/mes/wm/outsource-receipt/line'
import { DICT_TYPE, BarcodeBizTypeEnum } from '@/utils/constants'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { PrinterLabel } from '@/views/mes/wm/barcode/components'

import OutsourceReceiptDetailList from './detail-list.vue'
import OutsourceReceiptDetailForm from './detail-form.vue'

defineOptions({ name: 'OutsourceReceiptLineList' })

const props = defineProps<{
  receiptId: number
  formType: string
}>()

const { t } = useI18n()
const message = useMessage()

const isUpdate = computed(() => ['create', 'update'].includes(props.formType))
const isStock = computed(() => props.formType === 'stock')

// ==================== 列表 ====================

const loading = ref(false)
const list = ref<MesWmOutsourceReceiptLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmOutsourceReceiptLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  receiptId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.receiptId = props.receiptId
    const data = await getOutsourceReceiptLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除外协入库单行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteOutsourceReceiptLine(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

// ==================== 添加/编辑表单 ====================

const dialogVisible = ref(false)
const title = computed(() => `${lineFormType.value === 'update' ? '修改' : '添加'}外协入库单行`)
const lineFormType = ref('')
const formLoading = ref(false)
const formData = ref<Partial<MesWmOutsourceReceiptLineRespVO>>({
  id: undefined,
  receiptId: undefined,
  itemId: undefined,
  quantity: undefined,
  batchCode: undefined, // 仅展示，不提交
  productionDate: undefined,
  expireDate: undefined,
  lotNumber: undefined,
  iqcCheckFlag: false,
  remark: undefined
})
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '入库数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 新增或编辑外协入库单行 */
async function handleForm(id?: number) {
  dialogVisible.value = true
  lineFormType.value = id ? 'update' : 'create'
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getOutsourceReceiptLine(id)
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
    const { batchCode, ...rest } = formData.value // batchCode 不提交，由后端自动生成
    const data = {
      ...rest,
      receiptId: props.receiptId
    } as MesWmOutsourceReceiptLineSaveReqVO
    if (lineFormType.value === 'update') {
      await updateOutsourceReceiptLine(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createOutsourceReceiptLine(data)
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
  formData.value = {
    id: undefined,
    receiptId: undefined,
    itemId: undefined,
    quantity: undefined,
    batchCode: undefined,
    productionDate: undefined,
    expireDate: undefined,
    lotNumber: undefined,
    iqcCheckFlag: false,
    remark: undefined
  }
  formRef.value?.resetFields()
}

// ==================== 展开行：入库明细 ====================

const detailListRefs = ref<Record<number, InstanceType<typeof OutsourceReceiptDetailList>>>({})

/** 缓存子组件 ref */
function setDetailListRef(lineId: number, el: any) {
  if (el) {
    detailListRefs.value[lineId] = el
  }
}

// ==================== 入库明细表单 ====================

const detailFormRef = ref<InstanceType<typeof OutsourceReceiptDetailForm>>()

/** 上架：直接打开明细创建表单 */
function handlePicking(lineId: number) {
  const row = list.value.find((r) => r.id === lineId)
  openDetailForm(lineId, row?.itemId)
}

/** 打开入库明细表单 */
function openDetailForm(lineId: number, itemId?: number, detailId?: number) {
  detailFormRef.value?.open(lineId, itemId, detailId)
}

/** 明细表单提交成功后，刷新已展开行的 DetailList */
function onDetailFormSuccess(lineId: number) {
  detailListRefs.value[lineId]?.handleRefresh()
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
          <OutsourceReceiptDetailList
            :ref="(el: any) => setDetailListRef(scope.row.id, el)"
            :receipt-id="props.receiptId"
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
      <ElTableColumn label="入库数量" align="center" prop="quantity" width="100" />
      <ElTableColumn label="批次号" align="center" prop="batchCode" min-width="120" />
      <ElTableColumn label="是否检验" align="center" prop="iqcCheckFlag" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.iqcCheckFlag" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="质量状态" align="center" prop="qualityStatus" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_QUALITY_STATUS" :value="scope.row.qualityStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        v-if="isUpdate || isStock"
        label="操作"
        align="center"
        width="160"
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
          <ElFormItem label="物料" prop="itemId">
            <MdItemSelect v-model="formData.itemId" placeholder="请选择物料" class="!w-1/1" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="入库数量" prop="quantity">
            <ElInputNumber
              v-model="formData.quantity"
              :precision="2"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="批次号">
            <ElInput v-model="formData.batchCode" placeholder="系统自动生成" disabled />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="生产日期" prop="productionDate">
            <ElDatePicker
              v-model="formData.productionDate"
              type="date"
              value-format="x"
              placeholder="请选择生产日期"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="有效期" prop="expireDate">
            <ElDatePicker
              v-model="formData.expireDate"
              type="date"
              value-format="x"
              placeholder="请选择有效期"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="批号" prop="lotNumber">
            <ElInput v-model="formData.lotNumber" placeholder="请输入批号" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="是否质检" prop="iqcCheckFlag">
            <ElSwitch v-model="formData.iqcCheckFlag" />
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

  <!-- 入库明细添加/编辑弹窗 -->
  <OutsourceReceiptDetailForm
    ref="detailFormRef"
    :receipt-id="props.receiptId"
    @success="onDetailFormSuccess"
  />
</template>
