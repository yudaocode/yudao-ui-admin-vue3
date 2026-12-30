<!-- TMS 价格协议详情弹窗：只读 -->
<script lang="ts" setup>
import type {
  TmsPriceAgreementItemRespVO,
  TmsPriceAgreementRespVO
} from '@/api/tms/order/price-agreement'

import { getPriceAgreement } from '@/api/tms/order/price-agreement'
import { DICT_TYPE, TmsPriceTypeEnum } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { formatCount, formatFenToYuan } from '@/utils/number'

defineOptions({ name: 'TmsPriceAgreementDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<TmsPriceAgreementRespVO>()
const groupList = computed(() => {
  const groups = new Map<string, { title: string; items: TmsPriceAgreementItemRespVO[] }>()
  for (const item of detailData.value?.items || []) {
    const key = [item.startAreaId, item.endAreaId, item.goodsType, item.vehicleType].join('_')
    if (!groups.has(key)) {
      const goodsType = item.goodsType
        ? getDictLabel(DICT_TYPE.TMS_GOODS_TYPE, item.goodsType)
        : '不限货类'
      const vehicleType = item.vehicleType
        ? getDictLabel(DICT_TYPE.TMS_VEHICLE_TYPE, item.vehicleType)
        : '不限车型'
      const line = `${item.startAreaName || '不限'} → ${item.endAreaName || '不限'}`
      groups.set(key, { title: `${line} · ${goodsType} · ${vehicleType}`, items: [] })
    }
    groups.get(key)!.items.push(item)
  }
  return [...groups.values()]
}) // 按线路、货类、车型分组的明细

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = undefined
  loading.value = true
  try {
    const data = await getPriceAgreement(id)
    if (!data) {
      message.error('价格协议不存在')
      dialogVisible.value = false
      return
    }
    detailData.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 格式化阶梯区间 */
function formatTier(item: TmsPriceAgreementItemRespVO) {
  if (item.priceType === TmsPriceTypeEnum.FIXED) {
    return ''
  }
  const max = item.measureMax == null ? '∞' : formatCount(item.measureMax)
  return `[${formatCount(item.measureMin)}, ${max})`
}

/** 供父组件打开价格协议详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="960px" title="价格协议详情">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <ElDescriptions :column="2" border class="mb-12px">
          <ElDescriptionsItem label="协议编号">{{ detailData.no }}</ElDescriptionsItem>
          <ElDescriptionsItem label="协议名称">{{ detailData.name }}</ElDescriptionsItem>
          <ElDescriptionsItem label="协议方向">
            <DictTag :type="DICT_TYPE.TMS_FEE_DIRECTION" :value="detailData.direction" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="往来对象">{{ detailData.partnerName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="有效期">
            {{ `${detailData.effectiveStartDate} ~ ${detailData.effectiveEndDate}` }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="状态">
            <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注">{{ detailData.remark }}</ElDescriptionsItem>
        </ElDescriptions>
        <div v-for="group in groupList" :key="group.title" class="mb-16px">
          <div class="mb-8px font-bold">{{ group.title }}</div>
          <ElTable :data="group.items" border>
            <ElTableColumn align="center" label="阶梯区间" min-width="180">
              <template #default="{ row }">{{ formatTier(row) }}</template>
            </ElTableColumn>
            <ElTableColumn align="center" label="计价方式" prop="priceType" width="120">
              <template #default="{ row }">
                <DictTag :type="DICT_TYPE.TMS_PRICE_TYPE" :value="row.priceType" />
              </template>
            </ElTableColumn>
            <ElTableColumn align="right" label="单价(元)" prop="unitPrice" width="140">
              <template #default="{ row }">
                {{ formatFenToYuan(row.unitPrice) }}
              </template>
            </ElTableColumn>
          </ElTable>
        </div>
      </template>
    </div>
  </Dialog>
</template>
