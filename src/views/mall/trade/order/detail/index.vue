<!-- 交易订单详情页 -->
<script lang="ts" setup>
import type { DeliveryExpressSimpleRespVO } from '@/api/mall/trade/delivery/express'
import type { DeliveryPickUpStoreRespVO } from '@/api/mall/trade/delivery/pick-up-store'
import type { TradeOrderDetailRespVO } from '@/api/mall/trade/order'

import { getSimpleDeliveryExpressList } from '@/api/mall/trade/delivery/express'
import { getDeliveryPickUpStore } from '@/api/mall/trade/delivery/pick-up-store'
import { getOrderDetail, getOrderExpressTrackList, pickUpOrderById } from '@/api/mall/trade/order'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { formatFenToYuan, parseId } from '@/utils'
import { DICT_TYPE, DeliveryTypeEnum, TradeOrderStatusEnum } from '@/utils/constants'
import { getDictLabel, getDictObj } from '@/utils/dict'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { OrderDeliveryForm, OrderUpdateRemarkForm } from '@/views/mall/trade/order/components'

import OrderUpdateAddressForm from './modules/address-form.vue'
import OrderUpdatePriceForm from './modules/price-form.vue'

defineOptions({ name: 'TradeOrderDetail' })

const props = withDefaults(
  defineProps<{
    id?: number // 订单ID
    showPickUp?: boolean // 显示核销按钮
  }>(),
  {
    showPickUp: true
  }
)

const message = useMessage()
const { params } = useRoute()
const { delView } = useTagsViewStore()
const { push, currentRoute } = useRouter()

const id = parseId(params.id || props.id)
const detailData = ref<Partial<TradeOrderDetailRespVO>>({
  items: [],
  logs: []
}) // 订单详情
const deliveryExpressList = ref<DeliveryExpressSimpleRespVO[]>([])
const expressTrackList = ref<Array<{ time?: Date | string; content?: string }>>([])
const pickUpStore = ref<DeliveryPickUpStoreRespVO>()
const updateRemarkForm = ref<InstanceType<typeof OrderUpdateRemarkForm>>()
const deliveryFormRef = ref<InstanceType<typeof OrderDeliveryForm>>()
const updateAddressFormRef = ref<InstanceType<typeof OrderUpdateAddressForm>>()
const updatePriceFormRef = ref<InstanceType<typeof OrderUpdatePriceForm>>()

/** 获得 userType 颜色 */
function getUserTypeColor(type: number) {
  const dict = getDictObj(DICT_TYPE.USER_TYPE, type)
  switch (dict?.colorType) {
    case 'success':
      return '#67C23A'
    case 'info':
      return '#909399'
    case 'warning':
      return '#E6A23C'
    case 'danger':
      return '#F56C6C'
  }
  return '#409EFF'
}

/** 加载订单详情 */
async function getDetail() {
  if (id) {
    const res = (await getOrderDetail(id)) as TradeOrderDetailRespVO
    // 订单不存在时关闭页面返回
    if (!res) {
      message.error('交易订单不存在')
      close()
      return
    }
    detailData.value = res
  }
}

/** 订单详情是否已加载，未加载时禁用操作按钮 */
function isDetailLoaded(data: Partial<TradeOrderDetailRespVO>): data is TradeOrderDetailRespVO {
  return data.id !== undefined
}

/** 商家备注 */
function remark() {
  if (isDetailLoaded(detailData.value)) {
    updateRemarkForm.value?.open(detailData.value)
  }
}

/** 订单发货 */
function delivery() {
  if (isDetailLoaded(detailData.value)) {
    deliveryFormRef.value?.open(detailData.value)
  }
}

/** 修改收货地址 */
function updateAddress() {
  if (isDetailLoaded(detailData.value)) {
    updateAddressFormRef.value?.open(detailData.value)
  }
}

/** 订单调价 */
function updatePrice() {
  if (isDetailLoaded(detailData.value)) {
    updatePriceFormRef.value?.open(detailData.value)
  }
}

/** 核销 */
async function handlePickUp() {
  try {
    await message.confirm('确认核销订单吗？')
    // 提交
    await pickUpOrderById(detailData.value.id!)
    message.success('核销成功')
    // 刷新详情
    await getDetail()
  } catch {}
}

/** 关闭 tag */
function close() {
  delView(unref(currentRoute))
  push({ name: 'TradeOrder' })
}

/** 复制成功 */
function clipboardSuccess() {
  message.success('复制成功')
}

/** 初始化 */
onMounted(async () => {
  await getDetail()
  // 如果配送方式为快递，则查询物流公司
  if (detailData.value.deliveryType === DeliveryTypeEnum.EXPRESS.type) {
    deliveryExpressList.value = await getSimpleDeliveryExpressList()
    if (detailData.value.logisticsId) {
      expressTrackList.value = await getOrderExpressTrackList(detailData.value.id!)
    }
  } else if (detailData.value.deliveryType === DeliveryTypeEnum.PICK_UP.type) {
    if (detailData.value.pickUpStoreId) {
      pickUpStore.value = await getDeliveryPickUpStore(detailData.value.pickUpStoreId)
    }
  }
})
</script>

<template>
  <ContentWrap>
    <!-- 订单信息 -->
    <el-descriptions title="订单信息">
      <el-descriptions-item label="订单号: ">{{ detailData.no }}</el-descriptions-item>
      <el-descriptions-item label="买家: ">{{ detailData?.user?.nickname }}</el-descriptions-item>
      <el-descriptions-item label="订单类型: ">
        <DictTag :type="DICT_TYPE.TRADE_ORDER_TYPE" :value="detailData.type!" />
      </el-descriptions-item>
      <el-descriptions-item label="订单来源: ">
        <DictTag :type="DICT_TYPE.TERMINAL" :value="detailData.terminal!" />
      </el-descriptions-item>
      <el-descriptions-item label="买家留言: ">{{ detailData.userRemark }}</el-descriptions-item>
      <el-descriptions-item label="商家备注: ">{{ detailData.remark }}</el-descriptions-item>
      <el-descriptions-item label="支付单号: ">{{ detailData.payOrderId }}</el-descriptions-item>
      <el-descriptions-item label="付款方式: ">
        <DictTag :type="DICT_TYPE.PAY_CHANNEL_CODE" :value="detailData.payChannelCode!" />
      </el-descriptions-item>
      <el-descriptions-item v-if="detailData.brokerageUser" label="推广用户: ">
        {{ detailData.brokerageUser?.nickname }}
      </el-descriptions-item>
    </el-descriptions>

    <!-- 订单状态 -->
    <el-descriptions :column="1" title="订单状态">
      <el-descriptions-item label="订单状态: ">
        <DictTag :type="DICT_TYPE.TRADE_ORDER_STATUS" :value="detailData.status!" />
      </el-descriptions-item>
      <el-descriptions-item
        v-if="checkPermi(['trade:order:update', 'trade:order:pick-up'])"
        label-class-name="no-colon"
      >
        <el-button
          v-if="detailData.status! === TradeOrderStatusEnum.UNPAID.status"
          v-hasPermi="['trade:order:update']"
          type="primary"
          @click="updatePrice"
        >
          调整价格
        </el-button>
        <el-button
          v-hasPermi="['trade:order:update']"
          type="primary"
          :disabled="!isDetailLoaded(detailData)"
          @click="remark"
        >
          备注
        </el-button>
        <!-- 待发货 -->
        <template v-if="detailData.status! === TradeOrderStatusEnum.UNDELIVERED.status">
          <!-- 快递发货 -->
          <el-button
            v-if="detailData.deliveryType === DeliveryTypeEnum.EXPRESS.type"
            v-hasPermi="['trade:order:update']"
            type="primary"
            @click="delivery"
          >
            发货
          </el-button>
          <el-button
            v-if="detailData.deliveryType === DeliveryTypeEnum.EXPRESS.type"
            v-hasPermi="['trade:order:update']"
            type="primary"
            @click="updateAddress"
          >
            修改地址
          </el-button>
          <!-- 到店自提 -->
          <el-button
            v-if="detailData.deliveryType === DeliveryTypeEnum.PICK_UP.type && showPickUp"
            v-hasPermi="['trade:order:pick-up']"
            type="primary"
            @click="handlePickUp"
          >
            核销
          </el-button>
        </template>
      </el-descriptions-item>
      <el-descriptions-item>
        <template #label><span style="color: red">提醒: </span></template>
        买家付款成功后，货款将直接进入您的商户号（微信、支付宝）<br />
        请及时关注你发出的包裹状态，确保可以配送至买家手中 <br />
        如果买家表示没收到货或货物有问题，请及时联系买家处理，友好协商
      </el-descriptions-item>
    </el-descriptions>

    <!-- 商品信息 -->
    <el-descriptions title="商品信息">
      <el-descriptions-item labelClassName="no-colon">
        <el-row :gutter="20">
          <el-col :span="15">
            <el-table :data="detailData.items" border>
              <el-table-column label="商品" prop="spuName" width="auto">
                <template #default="{ row }">
                  {{ row.spuName }}
                  <el-tag v-for="property in row.properties" :key="property.propertyId">
                    {{ property.propertyName }}: {{ property.valueName }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="商品原价" prop="price" width="150">
                <template #default="{ row }">{{ formatFenToYuan(row.price) }}元</template>
              </el-table-column>
              <el-table-column label="数量" prop="count" width="100" />
              <el-table-column label="合计" prop="payPrice" width="150">
                <template #default="{ row }">{{ formatFenToYuan(row.payPrice) }}元</template>
              </el-table-column>
              <el-table-column label="售后状态" prop="afterSaleStatus" width="120">
                <template #default="{ row }">
                  <DictTag
                    :type="DICT_TYPE.TRADE_ORDER_ITEM_AFTER_SALE_STATUS"
                    :value="row.afterSaleStatus"
                  />
                </template>
              </el-table-column>
            </el-table>
          </el-col>
          <el-col :span="10" />
        </el-row>
      </el-descriptions-item>
    </el-descriptions>
    <el-descriptions :column="4">
      <!-- 第一层 -->
      <el-descriptions-item label="商品总额: ">
        {{ formatFenToYuan(detailData.totalPrice!) }} 元
      </el-descriptions-item>
      <el-descriptions-item label="运费金额: ">
        {{ formatFenToYuan(detailData.deliveryPrice!) }} 元
      </el-descriptions-item>
      <el-descriptions-item label="订单调价: ">
        {{ formatFenToYuan(detailData.adjustPrice!) }} 元
      </el-descriptions-item>
      <el-descriptions-item v-for="item in 1" :key="item" label-class-name="no-colon" />
      <!-- 第二层 -->
      <el-descriptions-item>
        <template #label><span style="color: red">优惠劵优惠: </span></template>
        {{ formatFenToYuan(detailData.couponPrice!) }} 元
      </el-descriptions-item>
      <el-descriptions-item>
        <template #label><span style="color: red">VIP 优惠: </span></template>
        {{ formatFenToYuan(detailData.vipPrice!) }} 元
      </el-descriptions-item>
      <el-descriptions-item>
        <template #label><span style="color: red">活动优惠: </span></template>
        {{ formatFenToYuan(detailData.discountPrice!) }} 元
      </el-descriptions-item>
      <el-descriptions-item>
        <template #label><span style="color: red">积分抵扣: </span></template>
        {{ formatFenToYuan(detailData.pointPrice!) }} 元
      </el-descriptions-item>
      <!-- 第三层 -->
      <el-descriptions-item v-for="item in 3" :key="item" label-class-name="no-colon" />
      <el-descriptions-item label="应付金额: ">
        {{ formatFenToYuan(detailData.payPrice!) }} 元
      </el-descriptions-item>
    </el-descriptions>

    <!-- 物流信息 -->
    <el-descriptions :column="4" title="收货信息">
      <el-descriptions-item label="配送方式: ">
        <DictTag :type="DICT_TYPE.TRADE_DELIVERY_TYPE" :value="detailData.deliveryType!" />
      </el-descriptions-item>
      <el-descriptions-item label="收货人: ">{{ detailData.receiverName }}</el-descriptions-item>
      <el-descriptions-item label="联系电话: ">
        {{ detailData.receiverMobile }}
      </el-descriptions-item>
      <!-- 快递配送 -->
      <div v-if="detailData.deliveryType === DeliveryTypeEnum.EXPRESS.type">
        <el-descriptions-item v-if="detailData.receiverDetailAddress" label="收货地址: ">
          {{ detailData.receiverAreaName }} {{ detailData.receiverDetailAddress }}
          <el-link
            v-clipboard:copy="detailData.receiverAreaName + ' ' + detailData.receiverDetailAddress"
            v-clipboard:success="clipboardSuccess"
            icon="ep:document-copy"
            type="primary"
          />
        </el-descriptions-item>
        <el-descriptions-item v-if="detailData.logisticsId" label="物流公司: ">
          {{ deliveryExpressList.find((item) => item.id === detailData.logisticsId)?.name }}
        </el-descriptions-item>
        <el-descriptions-item v-if="detailData.logisticsId" label="运单号: ">
          {{ detailData.logisticsNo }}
        </el-descriptions-item>
        <el-descriptions-item v-if="detailData.deliveryTime" label="发货时间: ">
          {{ formatDateTime(detailData.deliveryTime) }}
        </el-descriptions-item>
        <el-descriptions-item v-for="item in 2" :key="item" label-class-name="no-colon" />
        <el-descriptions-item v-if="expressTrackList.length > 0" label="物流详情: ">
          <el-timeline>
            <el-timeline-item
              v-for="(express, index) in expressTrackList"
              :key="index"
              :timestamp="formatDateTime(express.time)"
            >
              {{ express.content }}
            </el-timeline-item>
          </el-timeline>
        </el-descriptions-item>
      </div>
      <!-- 自提门店 -->
      <div v-if="detailData.deliveryType === DeliveryTypeEnum.PICK_UP.type">
        <el-descriptions-item v-if="detailData.pickUpStoreId" label="自提门店: ">
          {{ pickUpStore?.name }}
        </el-descriptions-item>
      </div>
    </el-descriptions>

    <!-- 订单日志 -->
    <el-descriptions title="订单操作日志">
      <el-descriptions-item labelClassName="no-colon">
        <el-timeline>
          <el-timeline-item
            v-for="(log, index) in detailData.logs"
            :key="index"
            :timestamp="formatDateTime(log.createTime!)"
            placement="top"
          >
            <div class="el-timeline-right-content">
              {{ log.content }}
            </div>
            <template #dot>
              <span
                :style="{ backgroundColor: getUserTypeColor(log.userType!) }"
                class="dot-node-style"
              >
                {{ getDictLabel(DICT_TYPE.USER_TYPE, log.userType)[0] }}
              </span>
            </template>
          </el-timeline-item>
        </el-timeline>
      </el-descriptions-item>
    </el-descriptions>
  </ContentWrap>

  <!-- 各种操作的弹窗 -->
  <OrderDeliveryForm ref="deliveryFormRef" @success="getDetail" />
  <OrderUpdateRemarkForm ref="updateRemarkForm" @success="getDetail" />
  <OrderUpdateAddressForm ref="updateAddressFormRef" @success="getDetail" />
  <OrderUpdatePriceForm ref="updatePriceFormRef" @success="getDetail" />
</template>

<style lang="scss" scoped>
:deep(.el-descriptions) {
  &:not(:nth-child(1)) {
    margin-top: 20px;
  }

  .el-descriptions__title {
    display: flex;
    align-items: center;

    &::before {
      display: inline-block;
      width: 3px;
      height: 20px;
      margin-right: 10px;
      background-color: #409eff;
      content: '';
    }
  }

  .el-descriptions-item__container {
    margin: 0 10px;

    .no-colon {
      margin: 0;

      &::after {
        content: '';
      }
    }
  }
}

// 时间线样式调整
:deep(.el-timeline) {
  margin: 10px 0 0 160px;

  .el-timeline-item__wrapper {
    position: relative;
    top: -20px;

    .el-timeline-item__timestamp {
      position: absolute !important;
      top: 10px;
      left: -150px;
    }
  }

  .el-timeline-right-content {
    display: flex;
    min-height: 30px;
    padding: 10px;
    background-color: var(--app-content-bg-color);
    border-radius: var(--el-card-border-radius);
    align-items: center;

    &::before {
      position: absolute;
      top: 10px;
      left: 13px; /* 将伪元素水平居中 */
      border-color: transparent var(--app-content-bg-color) transparent transparent; /* 尖角颜色，左侧朝向 */
      border-style: solid;
      border-width: 8px; /* 调整尖角大小 */
      content: ''; /* 必须设置 content 属性 */
    }
  }

  .dot-node-style {
    position: absolute;
    left: -5px;
    display: flex;
    width: 20px;
    height: 20px;
    font-size: 10px;
    color: #fff;
    border-radius: 50%;
    justify-content: center;
    align-items: center;
  }
}
</style>
