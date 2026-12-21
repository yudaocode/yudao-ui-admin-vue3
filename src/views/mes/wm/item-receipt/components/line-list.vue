<!-- 物料入库单行列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmItemReceiptLinePageReqVO,
  MesWmItemReceiptLineRespVO,
  MesWmItemReceiptLineSaveReqVO
} from '@/api/mes/wm/item-receipt/line'

import {
  createItemReceiptLine,
  deleteItemReceiptLine,
  getItemReceiptLine,
  getItemReceiptLinePage,
  updateItemReceiptLine
} from '@/api/mes/wm/item-receipt/line'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { BarcodeBizTypeEnum } from '@/utils/constants'
import { WmArrivalNoticeLineSelect } from '@/views/mes/wm/arrival-notice/components'
import { PrinterLabel } from '@/views/mes/wm/barcode/components'

import ItemReceiptDetailList from './detail-list.vue'
import ItemReceiptDetailForm from './detail-form.vue'

defineOptions({ name: 'ItemReceiptLineList' })

const props = defineProps<{
  receiptId: number
  noticeId?: number
  formType: string
}>()

const { t } = useI18n()
const message = useMessage()

const isUpdate = computed(() => ['create', 'update'].includes(props.formType))
const isStock = computed(() => props.formType === 'stock') // 是否为上架模式

// ==================== 列表 ====================

const loading = ref(false)
const list = ref<MesWmItemReceiptLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmItemReceiptLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  receiptId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.receiptId = props.receiptId
    const data = await getItemReceiptLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除物料入库单行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteItemReceiptLine(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

// ==================== 添加/编辑表单 ====================

const dialogVisible = ref(false)
const title = computed(() => `${lineFormType.value === 'update' ? '修改' : '添加'}物料入库单行`)
const lineFormType = ref('')
const formLoading = ref(false)
const hasNoticeId = computed(() => !!props.noticeId)
const defaultData: Partial<MesWmItemReceiptLineRespVO> = {
  id: undefined,
  receiptId: undefined,
  arrivalNoticeLineId: undefined,
  itemId: undefined,
  receivedQuantity: undefined,
  batchId: undefined,
  batchCode: undefined,
  productionDate: undefined,
  expireDate: undefined,
  lotNumber: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmItemReceiptLineRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  arrivalNoticeLineId: [{ required: true, message: '到货通知单行不能为空', trigger: 'change' }],
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  receivedQuantity: [{ required: true, message: '入库数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 到货通知单行变化时，自动填充物料信息 */
function handleNoticeLineChange(line: any) {
  if (line) {
    formData.value.itemId = line.itemId
    formData.value.receivedQuantity = line.arrivalQuantity
  }
}

/** 新增或编辑物料入库单行 */
async function handleForm(id?: number) {
  dialogVisible.value = true
  lineFormType.value = id ? 'update' : 'create'
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getItemReceiptLine(id)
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
      receiptId: props.receiptId
    } as MesWmItemReceiptLineSaveReqVO
    if (lineFormType.value === 'update') {
      await updateItemReceiptLine(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createItemReceiptLine(data)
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
  formRef.value?.resetFields()
}

// ==================== 展开行：上架明细 ====================

const detailListRefs = ref<Record<number, InstanceType<typeof ItemReceiptDetailList>>>({})

/** 缓存子组件 ref */
function setDetailListRef(lineId: number, el: any) {
  if (el) {
    detailListRefs.value[lineId] = el
  }
}

// ==================== 上架明细表单（LineList 层级持有） ====================

const detailFormRef = ref<InstanceType<typeof ItemReceiptDetailForm>>()

/** 上架：直接打开明细创建表单 */
function handleStock(lineId: number) {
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

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <div class="overflow-hidden">
    <el-button v-if="isUpdate" type="primary" plain @click="handleForm()" class="mb-10px">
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
          <ItemReceiptDetailList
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
      </el-table-column>
      <el-table-column label="物料编码" align="center" prop="itemCode" min-width="120" />
      <el-table-column label="物料名称" align="center" prop="itemName" min-width="140" />
      <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" width="80" />
      <el-table-column label="入库数量" align="center" prop="receivedQuantity" width="100" />
      <el-table-column label="批次号" align="center" prop="batchCode" min-width="120" />
      <el-table-column
        v-if="isUpdate || isStock"
        label="操作"
        align="center"
        width="160"
        fixed="right"
      >
        <template #default="scope">
          <el-button v-if="isUpdate" link type="primary" @click="handleForm(scope.row.id)">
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
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </div>

  <!-- 添加/编辑行弹窗 -->
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <el-row>
        <el-col :span="8" v-if="hasNoticeId">
          <el-form-item label="到货通知单行" prop="arrivalNoticeLineId">
            <WmArrivalNoticeLineSelect
              v-model="formData.arrivalNoticeLineId"
              :notice-id="props.noticeId"
              @change="handleNoticeLineChange"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="物料" prop="itemId">
            <MdItemSelect
              v-model="formData.itemId"
              placeholder="请选择物料"
              class="!w-1/1"
              :disabled="!!formData.arrivalNoticeLineId"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="入库数量" prop="receivedQuantity">
            <el-input-number
              v-model="formData.receivedQuantity"
              :precision="2"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="生产日期" prop="productionDate">
            <el-date-picker
              v-model="formData.productionDate"
              type="date"
              value-format="x"
              placeholder="请选择生产日期"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="有效期" prop="expireDate">
            <el-date-picker
              v-model="formData.expireDate"
              type="date"
              value-format="x"
              placeholder="请选择有效期"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="生产批号" prop="lotNumber">
            <el-input v-model="formData.lotNumber" placeholder="请输入生产批号" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="批次号" prop="batchCode">
            <el-input v-model="formData.batchCode" disabled placeholder="由填写信息自动生成" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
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
  <ItemReceiptDetailForm
    ref="detailFormRef"
    :receipt-id="props.receiptId"
    @success="onDetailFormSuccess"
  />
</template>
