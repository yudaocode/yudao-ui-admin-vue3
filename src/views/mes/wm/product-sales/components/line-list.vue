<!-- 销售出库行列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmProductSalesLinePageReqVO,
  MesWmProductSalesLineRespVO,
  MesWmProductSalesLineSaveReqVO
} from '@/api/mes/wm/product-sales/line'

import {
  createProductSalesLine,
  deleteProductSalesLine,
  getProductSalesLine,
  getProductSalesLinePage,
  updateProductSalesLine
} from '@/api/mes/wm/product-sales/line'
import { DICT_TYPE } from '@/utils/constants'
import { getBoolDictOptions } from '@/utils/dict'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { WmSalesNoticeLineSelect } from '@/views/mes/wm/sales-notice/components'

import ProductSalesDetailForm from './detail-form.vue'
import ProductSalesDetailList from './detail-list.vue'

defineOptions({ name: 'ProductSalesLineList' })

const props = defineProps<{
  salesId: number
  noticeId?: number
  formType: string
}>()

const { t } = useI18n()
const message = useMessage()

const isUpdate = computed(() => ['create', 'update'].includes(props.formType))
const isPick = computed(() => props.formType === 'stock') // 是否为拣货模式
const hasNoticeId = computed(() => !!props.noticeId)

// ==================== 列表 ====================

const loading = ref(false)
const list = ref<MesWmProductSalesLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmProductSalesLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  salesId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.salesId = props.salesId
    const data = await getProductSalesLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除销售出库行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteProductSalesLine(id)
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
const formData = ref<Partial<MesWmProductSalesLineRespVO>>({
  id: undefined,
  salesId: undefined,
  noticeLineId: undefined,
  itemId: undefined,
  quantity: undefined,
  batchCode: undefined,
  oqcCheckFlag: false,
  remark: undefined
})
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '出库数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 新增或编辑销售出库行 */
async function handleForm(type: string, id?: number) {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '添加物料出库单行' : '修改物料出库单行'
  lineFormType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getProductSalesLine(id)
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

/** 发货通知单行变化时，自动填充物料信息 */
function handleNoticeLineChange(line: any) {
  if (line) {
    formData.value.itemId = line.itemId
    formData.value.quantity = line.quantity
    formData.value.batchCode = line.batchCode
    formData.value.oqcCheckFlag = line.oqcCheckFlag ?? false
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
      salesId: props.salesId
    } as MesWmProductSalesLineSaveReqVO
    if (lineFormType.value === 'create') {
      await createProductSalesLine(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateProductSalesLine(data)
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
    salesId: undefined,
    noticeLineId: undefined,
    itemId: undefined,
    quantity: undefined,
    batchCode: undefined,
    oqcCheckFlag: false,
    remark: undefined
  }
  formRef.value?.resetFields()
}

// ==================== 展开行：拣货明细 ====================

const detailListRefs = ref<Record<number, InstanceType<typeof ProductSalesDetailList>>>({})

/** 缓存子组件 ref */
function setDetailListRef(lineId: number, el: any) {
  if (el) {
    detailListRefs.value[lineId] = el
  }
}

// ==================== 拣货明细表单（LineList 层级持有） ====================

const detailFormRef = ref<InstanceType<typeof ProductSalesDetailForm>>()

/** 拣货：直接打开明细创建表单 */
function handlePick(lineId: number) {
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
          <ProductSalesDetailList
            :ref="(el: any) => setDetailListRef(scope.row.id, el)"
            :sales-id="props.salesId"
            :line-id="scope.row.id"
            :item-id="scope.row.itemId"
            :form-type="props.formType"
            @edit-detail="
              (detailId: number) => handleDetailForm(scope.row.id, scope.row.itemId, detailId)
            "
          />
        </template>
      </el-table-column>
      <el-table-column label="产品编码" align="center" prop="itemCode" min-width="120" />
      <el-table-column label="产品名称" align="center" prop="itemName" min-width="140" />
      <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" width="80" />
      <el-table-column label="出库数量" align="center" prop="quantity" width="100" />
      <el-table-column label="批次号" align="center" prop="batchCode" min-width="120" />
      <el-table-column label="是否校验" align="center" prop="oqcCheckFlag" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.oqcCheckFlag" />
        </template>
      </el-table-column>
      <el-table-column
        label="备注"
        align="center"
        prop="remark"
        min-width="150"
        show-overflow-tooltip
      />
      <el-table-column
        v-if="isUpdate || isPick"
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
          <el-button v-if="isPick" link type="success" @click="handlePick(scope.row.id)">
            拣货
          </el-button>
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
        <el-col :span="8" v-if="hasNoticeId">
          <el-form-item label="发货通知单行" prop="noticeLineId">
            <WmSalesNoticeLineSelect
              v-model="formData.noticeLineId"
              :notice-id="props.noticeId"
              @change="handleNoticeLineChange"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="产品" prop="itemId">
            <MdItemSelect
              v-model="formData.itemId"
              placeholder="请选择产品"
              class="!w-1/1"
              :disabled="!!formData.noticeLineId"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="批次号" prop="batchCode">
            <el-input v-model="formData.batchCode" placeholder="请输入批次号" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="出库数量" prop="quantity">
            <el-input-number
              v-model="formData.quantity"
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
          <el-form-item label="是否校验" prop="oqcCheckFlag">
            <el-radio-group v-model="formData.oqcCheckFlag">
              <el-radio
                v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
                :key="dict.value + ''"
                :value="dict.value"
              >
                {{ dict.label }}
              </el-radio>
            </el-radio-group>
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

  <!-- 拣货明细添加/编辑弹窗 -->
  <ProductSalesDetailForm
    ref="detailFormRef"
    :sales-id="props.salesId"
    @success="handleDetailSuccess"
  />
</template>
