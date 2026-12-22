<!-- 物料批次属性配置表单 -->
<script lang="ts" setup>
import type {
  MesMdItemBatchConfigRespVO,
  MesMdItemBatchConfigSaveReqVO
} from '@/api/mes/md/item/batch-config'

import { getBatchConfigByItemId, saveBatchConfig } from '@/api/mes/md/item/batch-config'
import { MesItemOrProductEnum } from '@/utils/constants'

defineOptions({ name: 'MdItemBatchConfigForm' })

const props = defineProps<{
  itemId: number
  itemOrProduct: string
  formType?: string
}>()

const message = useMessage()
const { t } = useI18n()
const loading = ref(false)
const formData = ref<Partial<MesMdItemBatchConfigRespVO>>({
  itemId: props.itemId,
  produceDateFlag: false,
  expireDateFlag: false,
  receiptDateFlag: false,
  vendorFlag: false,
  clientFlag: false,
  salesOrderCodeFlag: false,
  purchaseOrderCodeFlag: false,
  workorderFlag: false,
  taskFlag: false,
  workstationFlag: false,
  toolFlag: false,
  moldFlag: false,
  lotNumberFlag: false,
  qualityStatusFlag: false
})
const isReadOnly = computed(() => props.formType === 'detail')

/** 加载已有配置 */
async function loadData() {
  loading.value = true
  try {
    const data = await getBatchConfigByItemId(props.itemId)
    if (data) {
      formData.value = { ...formData.value, ...data }
    }
  } finally {
    loading.value = false
  }
}

/** 保存 */
async function handleSave() {
  // 校验至少选中一个属性
  const hasAny =
    formData.value.produceDateFlag ||
    formData.value.expireDateFlag ||
    formData.value.receiptDateFlag ||
    formData.value.vendorFlag ||
    formData.value.clientFlag ||
    formData.value.salesOrderCodeFlag ||
    formData.value.purchaseOrderCodeFlag ||
    formData.value.workorderFlag ||
    formData.value.taskFlag ||
    formData.value.workstationFlag ||
    formData.value.toolFlag ||
    formData.value.moldFlag ||
    formData.value.lotNumberFlag ||
    formData.value.qualityStatusFlag
  if (!hasAny) {
    message.warning('至少选择一个批次属性')
    return
  }

  loading.value = true
  try {
    formData.value.itemId = props.itemId
    await saveBatchConfig(formData.value as MesMdItemBatchConfigSaveReqVO)
    message.success(t('common.saveSuccess'))
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(loadData)
</script>

<template>
  <ElForm ref="formRef" :model="formData" v-loading="loading" :disabled="isReadOnly">
    <div v-if="!isReadOnly" class="flex justify-end mb-10px">
      <ElButton type="primary" size="small" @click="handleSave" :loading="loading">
        保存批次属性
      </ElButton>
    </div>
    <div class="grid grid-cols-5 gap-x-20px">
      <!-- 通用属性（ITEM 和 PRODUCT 都可见） -->
      <ElCheckbox v-model="formData.produceDateFlag">生产日期</ElCheckbox>
      <ElCheckbox v-model="formData.qualityStatusFlag">质量状态</ElCheckbox>

      <!-- ITEM（原材料）特有属性 -->
      <template v-if="itemOrProduct === MesItemOrProductEnum.ITEM.value">
        <ElCheckbox v-model="formData.vendorFlag">供应商</ElCheckbox>
        <ElCheckbox v-model="formData.purchaseOrderCodeFlag">采购订单编号</ElCheckbox>
        <ElCheckbox v-model="formData.lotNumberFlag">生产批号</ElCheckbox>
        <ElCheckbox v-model="formData.expireDateFlag">有效期</ElCheckbox>
        <ElCheckbox v-model="formData.receiptDateFlag">入库日期</ElCheckbox>
      </template>

      <!-- PRODUCT（产品）特有属性 -->
      <template v-if="itemOrProduct === MesItemOrProductEnum.PRODUCT.value">
        <ElCheckbox v-model="formData.clientFlag">客户</ElCheckbox>
        <ElCheckbox v-model="formData.salesOrderCodeFlag">销售订单编号</ElCheckbox>
        <ElCheckbox v-model="formData.workorderFlag">生产工单</ElCheckbox>
        <ElCheckbox v-model="formData.taskFlag">生产任务</ElCheckbox>
        <ElCheckbox v-model="formData.workstationFlag">工作站</ElCheckbox>
        <ElCheckbox v-model="formData.toolFlag">工具</ElCheckbox>
        <ElCheckbox v-model="formData.moldFlag">模具</ElCheckbox>
      </template>
    </div>
  </ElForm>
</template>
