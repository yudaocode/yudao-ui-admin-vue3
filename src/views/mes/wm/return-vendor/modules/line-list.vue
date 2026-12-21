<!-- 供应商退货行列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmReturnVendorLinePageReqVO,
  MesWmReturnVendorLineRespVO,
  MesWmReturnVendorLineSaveReqVO
} from '@/api/mes/wm/return-vendor/line'

import {
  createReturnVendorLine,
  deleteReturnVendorLine,
  getReturnVendorLine,
  getReturnVendorLinePage,
  updateReturnVendorLine
} from '@/api/mes/wm/return-vendor/line'
import { BarcodeBizTypeEnum } from '@/utils/constants'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { PrinterLabel } from '@/views/mes/wm/barcode/components'
import { WmBatchSelect } from '@/views/mes/wm/batch/components'

import ReturnVendorDetailForm from './detail-form.vue'
import ReturnVendorDetailList from './detail-list.vue'

defineOptions({ name: 'ReturnVendorLineList' })

const props = defineProps<{
  returnId: number
  formType: string
  vendorId?: number // 供应商 ID，用于透传给批次选择器过滤
}>()

const { t } = useI18n()
const message = useMessage()

const isUpdate = computed(() => ['create', 'update'].includes(props.formType))
const isStock = computed(() => props.formType === 'stock') // 是否为拣货模式

// ==================== 列表 ====================

const loading = ref(false)
const list = ref<MesWmReturnVendorLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmReturnVendorLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  returnId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.returnId = props.returnId
    const data = await getReturnVendorLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除供应商退货行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteReturnVendorLine(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

// ==================== 添加/编辑表单 ====================

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const lineFormType = ref('')
const formData = ref<Partial<MesWmReturnVendorLineRespVO>>({
  id: undefined,
  returnId: undefined,
  itemId: undefined,
  quantity: undefined,
  batchId: undefined,
  batchCode: undefined,
  remark: undefined
})
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '退货数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 物料变化时，自动填充信息 */
function handleItemChange(item: any) {
  if (item) {
    formData.value.itemId = item.id
  }
}

/** 批次选中回调，同步 batchCode */
function handleBatchChange(batch: any) {
  formData.value.batchCode = batch?.code
}

/** 新增或编辑供应商退货行 */
async function handleForm(type: string, id?: number) {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '添加供应商退货单行' : '修改供应商退货单行'
  lineFormType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getReturnVendorLine(id)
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
    } as MesWmReturnVendorLineSaveReqVO
    if (lineFormType.value === 'create') {
      await createReturnVendorLine(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateReturnVendorLine(data)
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
    batchCode: undefined,
    remark: undefined
  }
  formRef.value?.resetFields()
}

// ==================== 展开行：拣货明细 ====================

const detailListRefs = ref<Record<number, InstanceType<typeof ReturnVendorDetailList>>>({})

/** 缓存子组件 ref */
function setDetailListRef(lineId: number, el: any) {
  if (el) {
    detailListRefs.value[lineId] = el
  }
}

// ==================== 拣货明细表单（LineList 层级持有） ====================

const detailFormRef = ref<InstanceType<typeof ReturnVendorDetailForm>>()

/** 拣货：直接打开明细创建表单 */
function handlePicking(lineId: number) {
  const row = list.value.find((r) => r.id === lineId)
  handleDetailForm(lineId, row?.itemId)
}

/** 新增或编辑拣货明细 */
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
    <ElButton v-if="isUpdate" type="primary" plain @click="handleForm('create')" class="mb-10px">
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
          <ReturnVendorDetailList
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
      </ElTableColumn>
      <ElTableColumn label="物料编码" align="center" prop="itemCode" min-width="120" />
      <ElTableColumn label="物料名称" align="center" prop="itemName" min-width="140" />
      <ElTableColumn label="规格型号" align="center" prop="specification" min-width="120" />
      <ElTableColumn label="单位" align="center" prop="unitMeasureName" width="80" />
      <ElTableColumn label="退货数量" align="center" prop="quantity" width="100" />
      <ElTableColumn label="批次号" align="center" prop="batchCode" width="150" />
      <ElTableColumn
        v-if="isUpdate || isStock"
        label="操作"
        align="center"
        width="160"
        fixed="right"
      >
        <template #default="scope">
          <ElButton v-if="isUpdate" link type="primary" @click="handleForm('update', scope.row.id)">
            编辑
          </ElButton>
          <ElButton v-if="isUpdate" link type="danger" @click="handleDelete(scope.row.id)">
            删除
          </ElButton>
          <ElButton v-if="isStock" link type="success" @click="handlePicking(scope.row.id)">
            拣货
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
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="产品物料" prop="itemId">
            <MdItemSelect
              v-model="formData.itemId"
              placeholder="请选择产品物料"
              class="!w-1/1"
              @change="handleItemChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="退货数量" prop="quantity">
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
          <ElFormItem label="批次号" prop="batchId">
            <WmBatchSelect
              v-model="formData.batchId"
              :item-id="formData.itemId"
              :vendor-id="props.vendorId"
              @change="handleBatchChange"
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
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>

  <!-- 拣货明细添加/编辑弹窗 -->
  <ReturnVendorDetailForm
    ref="detailFormRef"
    :return-id="props.returnId"
    @success="handleDetailSuccess"
  />
</template>
