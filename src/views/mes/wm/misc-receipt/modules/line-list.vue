<!-- 杂项入库行列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmMiscReceiptLineRespVO,
  MesWmMiscReceiptLineSaveReqVO
} from '@/api/mes/wm/misc-receipt/line'

import {
  createMiscReceiptLine,
  deleteMiscReceiptLine,
  getMiscReceiptLine,
  getMiscReceiptLineListByReceiptId,
  updateMiscReceiptLine
} from '@/api/mes/wm/misc-receipt/line'
import { MdItemSelect } from '@/views/mes/md/item/components'
import {
  WmWarehouseAreaSelect,
  WmWarehouseLocationSelect,
  WmWarehouseSelect
} from '@/views/mes/wm/warehouse/components'

defineOptions({ name: 'MiscReceiptLineList' })

const props = defineProps<{
  receiptId: number
  formType: string
}>()

const message = useMessage()
const { t } = useI18n()

const isEditable = computed(() => ['create', 'update'].includes(props.formType))

const loading = ref(false)
const list = ref<MesWmMiscReceiptLineRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getMiscReceiptLineListByReceiptId(props.receiptId)
  } finally {
    loading.value = false
  }
}

/** 删除杂项入库行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteMiscReceiptLine(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

const dialogVisible = ref(false)
const formLoading = ref(false)
const lineFormType = ref<string>('create')
const dialogTitle = computed(() => (lineFormType.value === 'create' ? '添加物料' : '编辑物料'))
const formData = ref<Partial<MesWmMiscReceiptLineRespVO>>({
  id: undefined,
  receiptId: props.receiptId,
  itemId: undefined,
  quantity: undefined,
  batchCode: undefined,
  warehouseId: undefined,
  locationId: undefined,
  areaId: undefined,
  remark: undefined
})
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  quantity: [
    { required: true, message: '入库数量不能为空', trigger: 'blur' },
    { type: 'number', min: 0.01, message: '入库数量必须大于 0', trigger: 'blur' }
  ],
  warehouseId: [{ required: true, message: '仓库不能为空', trigger: 'change' }],
  locationId: [{ required: true, message: '库区不能为空', trigger: 'change' }],
  areaId: [{ required: true, message: '库位不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 仓库变化时，清空库区和库位 */
function handleWarehouseChange() {
  formData.value.locationId = undefined
  formData.value.areaId = undefined
}

/** 库区变化时，清空库位 */
function handleLocationChange() {
  formData.value.areaId = undefined
}

/** 新增或编辑杂项入库行 */
async function handleForm(type: string, id?: number) {
  dialogVisible.value = true
  lineFormType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getMiscReceiptLine(id)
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
    const data = formData.value as MesWmMiscReceiptLineSaveReqVO
    if (lineFormType.value === 'create') {
      await createMiscReceiptLine(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateMiscReceiptLine(data)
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
    receiptId: props.receiptId,
    itemId: undefined,
    quantity: undefined,
    batchCode: undefined,
    warehouseId: undefined,
    locationId: undefined,
    areaId: undefined,
    remark: undefined
  }
  formRef.value?.resetFields()
}

watch(
  () => props.receiptId,
  () => {
    if (props.receiptId) {
      handleRefresh()
    }
  }
)

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <div>
    <ElButton v-if="isEditable" type="primary" plain @click="handleForm('create')" class="mb-10px">
      <Icon icon="ep:plus" class="mr-5px" /> 添加物料
    </ElButton>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <ElTableColumn label="物料编码" align="center" prop="itemCode" min-width="120" />
      <ElTableColumn label="物料名称" align="center" prop="itemName" min-width="140" />
      <ElTableColumn label="规格型号" align="center" prop="specification" min-width="120" />
      <ElTableColumn label="单位" align="center" prop="unitMeasureName" width="80" />
      <ElTableColumn label="入库数量" align="center" prop="quantity" width="100" />
      <ElTableColumn label="批次号" align="center" prop="batchCode" min-width="120" />
      <ElTableColumn label="仓库" align="center" prop="warehouseName" min-width="100" />
      <ElTableColumn label="库区" align="center" prop="locationName" min-width="100" />
      <ElTableColumn label="库位" align="center" prop="areaName" min-width="100" />
      <ElTableColumn v-if="isEditable" label="操作" align="center" width="160" fixed="right">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('update', scope.row.id)">
            编辑
          </ElButton>
          <ElButton link type="danger" @click="handleDelete(scope.row.id)"> 删除 </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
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
          <ElFormItem label="物料" prop="itemId">
            <MdItemSelect v-model="formData.itemId" placeholder="请选择物料" class="!w-1/1" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="入库数量" prop="quantity">
            <ElInputNumber
              v-model="formData.quantity"
              :precision="2"
              :min="0.01"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="批次号" prop="batchCode">
            <ElInput v-model="formData.batchCode" placeholder="请输入批次号" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="仓库" prop="warehouseId">
            <WmWarehouseSelect
              v-model="formData.warehouseId"
              placeholder="请选择仓库"
              class="!w-1/1"
              @change="handleWarehouseChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="库区" prop="locationId">
            <WmWarehouseLocationSelect
              v-model="formData.locationId"
              :warehouse-id="formData.warehouseId"
              placeholder="请选择库区"
              class="!w-1/1"
              @change="handleLocationChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="库位" prop="areaId">
            <WmWarehouseAreaSelect
              v-model="formData.areaId"
              :location-id="formData.locationId"
              placeholder="请选择库位"
              class="!w-1/1"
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
</template>
