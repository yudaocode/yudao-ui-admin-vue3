<!-- 销售退货行列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmReturnSalesLinePageReqVO,
  MesWmReturnSalesLineRespVO,
  MesWmReturnSalesLineSaveReqVO
} from '@/api/mes/wm/return-sales/line'

import {
  createReturnSalesLine,
  deleteReturnSalesLine,
  getReturnSalesLine,
  getReturnSalesLinePage,
  updateReturnSalesLine
} from '@/api/mes/wm/return-sales/line'
import { DICT_TYPE, BarcodeBizTypeEnum } from '@/utils/constants'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { PrinterLabel } from '@/views/mes/wm/barcode/components'
import { WmBatchSelect } from '@/views/mes/wm/batch/components'

import ReturnSalesDetailForm from './detail-form.vue'
import ReturnSalesDetailList from './detail-list.vue'

defineOptions({ name: 'ReturnSalesLineList' })

const props = defineProps<{
  returnId: number
  formType: string
  clientId?: number // 客户 ID，用于透传给批次选择器过滤
  salesOrderCode?: string // 销售订单编号，用于透传给批次选择器过滤
}>()

const { t } = useI18n()
const message = useMessage()

const isUpdate = computed(() => ['create', 'update'].includes(props.formType))
const isStock = computed(() => props.formType === 'stock') // 是否为上架模式

// ==================== 列表 ====================

const loading = ref(false)
const list = ref<MesWmReturnSalesLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmReturnSalesLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  returnId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.returnId = props.returnId
    const data = await getReturnSalesLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除销售退货行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteReturnSalesLine(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

// ==================== 添加/编辑表单 ====================

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const lineFormType = ref('')
const formData = ref<Partial<MesWmReturnSalesLineRespVO>>({
  id: undefined,
  returnId: undefined,
  itemId: undefined,
  quantity: undefined,
  batchId: undefined,
  rqcCheckFlag: false,
  remark: undefined
})
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '退货数量不能为空', trigger: 'blur' }],
  rqcCheckFlag: [{ required: true, message: '需要质检不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 新增或编辑销售退货行 */
async function handleForm(type: string, id?: number) {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '添加销售退货单行' : '修改销售退货单行'
  lineFormType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getReturnSalesLine(id)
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
  // 提交请求
  formLoading.value = true
  try {
    const data = {
      ...formData.value,
      returnId: props.returnId
    } as MesWmReturnSalesLineSaveReqVO
    if (lineFormType.value === 'create') {
      await createReturnSalesLine(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateReturnSalesLine(data)
      message.success(t('common.updateSuccess'))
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
    returnId: undefined,
    itemId: undefined,
    quantity: undefined,
    batchId: undefined,
    rqcCheckFlag: false,
    remark: undefined
  }
  formRef.value?.resetFields()
}

// ==================== 展开行：上架明细 ====================

const detailListRefs = ref<Record<number, InstanceType<typeof ReturnSalesDetailList>>>({})

/** 缓存子组件 ref */
function setDetailListRef(lineId: number, el: any) {
  if (el) {
    detailListRefs.value[lineId] = el
  }
}

// ==================== 上架明细表单（LineList 层级持有） ====================

const detailFormRef = ref<InstanceType<typeof ReturnSalesDetailForm>>()

/** 上架：直接打开明细创建表单 */
function handleStock(lineId: number) {
  const row = list.value.find((r) => r.id === lineId)
  handleDetailForm(lineId, row?.itemId)
}

/** 新增或编辑上架明细 */
function handleDetailForm(lineId: number, itemId?: number, detailId?: number) {
  detailFormRef.value?.open(lineId, itemId, detailId)
}

/** 明细表单提交成功后，刷新已展开行的明细列表 */
function handleDetailSuccess(lineId: number) {
  detailListRefs.value[lineId]?.handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <div class="overflow-hidden">
    <el-button v-if="isUpdate" type="primary" plain @click="handleForm('create')" class="mb-10px">
      <Icon icon="ep:plus" class="mr-5px" /> 添加物料
    </el-button>
    <el-table
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      border
      :row-key="(row: any) => row.id"
    >
      <el-table-column type="expand">
        <template #default="scope">
          <ReturnSalesDetailList
            :ref="(el: any) => setDetailListRef(scope.row.id, el)"
            :return-id="props.returnId"
            :line-id="scope.row.id"
            :item-id="scope.row.itemId"
            :form-type="props.formType"
            @edit-detail="
              (detailId: number) => handleDetailForm(scope.row.id, scope.row.itemId, detailId)
            "
          />
        </template>
      </el-table-column>
      <el-table-column label="物料编码" align="center" prop="itemCode" min-width="120" />
      <el-table-column label="物料名称" align="center" prop="itemName" min-width="140" />
      <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" width="80" />
      <el-table-column label="退货数量" align="center" prop="quantity" width="100" />
      <el-table-column label="批次号" align="center" prop="batchCode" min-width="120" />
      <el-table-column label="是否需要质检" align="center" prop="rqcCheckFlag">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.rqcCheckFlag" />
        </template>
      </el-table-column>
      <el-table-column label="质量状态" align="center" prop="qualityStatus" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_QUALITY_STATUS" :value="scope.row.qualityStatus" />
        </template>
      </el-table-column>
      <el-table-column
        v-if="isUpdate || isStock"
        label="操作"
        align="center"
        width="160"
        fixed="right"
      >
        <template #default="scope">
          <el-button
            v-if="isUpdate"
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button v-if="isUpdate" link type="danger" @click="handleDelete(scope.row.id)">
            删除
          </el-button>
          <el-button v-if="isStock" link type="success" @click="handleStock(scope.row.id)">
            上架
          </el-button>
          <PrinterLabel
            v-if="isStock"
            :bizId="scope.row.batchId"
            :bizCode="scope.row.batchCode"
            :bizType="BarcodeBizTypeEnum.BATCH"
          />
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </div>

  <!-- 添加/编辑行弹窗 -->
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="960px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <el-row>
        <el-col :span="8">
          <el-form-item label="物料" prop="itemId">
            <MdItemSelect v-model="formData.itemId" placeholder="请选择物料" class="!w-1/1" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="退货数量" prop="quantity">
            <el-input-number
              v-model="formData.quantity"
              :precision="2"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="批次" prop="batchId">
            <WmBatchSelect
              v-model="formData.batchId"
              :item-id="formData.itemId"
              :client-id="props.clientId"
              :sales-order-code="props.salesOrderCode"
              placeholder="请选择批次"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="需要质检" prop="rqcCheckFlag">
            <el-switch v-model="formData.rqcCheckFlag" />
          </el-form-item>
        </el-col>
        <el-col :span="16">
          <el-form-item label="备注" prop="remark">
            <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>

  <!-- 上架明细添加/编辑弹窗 -->
  <ReturnSalesDetailForm
    ref="detailFormRef"
    :return-id="props.returnId"
    @success="handleDetailSuccess"
  />
</template>
