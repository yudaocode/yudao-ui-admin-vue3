<!-- 售后退款详情页 -->
<script lang="ts" setup>
import type { AfterSaleDetailRespVO } from '@/api/mall/trade/after-sale'

import {
  agreeAfterSale,
  getAfterSaleDetail,
  receiveAfterSale,
  refundAfterSale,
  refuseAfterSale
} from '@/api/mall/trade/after-sale'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { formatFenToYuan, parseId } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel, getDictObj } from '@/utils/dict'
import { formatDateTime } from '@/utils/date'

import UpdateAuditReasonForm from './modules/disagree-form.vue'

defineOptions({ name: 'TradeAfterSaleDetail' })

const { t } = useI18n()
const message = useMessage()
const { params } = useRoute()
const { push, currentRoute } = useRouter()
const { delView } = useTagsViewStore()

const detailData = ref<Partial<AfterSaleDetailRespVO>>({
  logs: []
})
const updateAuditReasonFormRef = ref<InstanceType<typeof UpdateAuditReasonForm>>() // 拒绝售后表单 Ref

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

/** 加载售后详情 */
async function getDetail() {
  const id = parseId(params.id)
  if (id) {
    const res = await getAfterSaleDetail(id)
    // 没有表单信息则关闭页面返回
    if (res == null) {
      message.notifyError('售后订单不存在')
      close()
      return
    }
    detailData.value = res
  }
}

/** 同意售后 */
async function agree() {
  try {
    await message.confirm('是否同意售后？')
    await agreeAfterSale(detailData.value.id!)
    // 提示成功
    message.success(t('common.success'))
    await getDetail()
  } catch {}
}

/** 拒绝售后 */
async function disagree() {
  updateAuditReasonFormRef.value?.open(detailData.value)
}

/** 确认收货 */
async function receive() {
  try {
    await message.confirm('是否确认收货？')
    await receiveAfterSale(detailData.value.id!)
    // 提示成功
    message.success(t('common.success'))
    await getDetail()
  } catch {}
}

/** 拒绝收货 */
async function refuse() {
  try {
    await message.confirm('是否拒绝收货？')
    await refuseAfterSale(detailData.value.id!)
    // 提示成功
    message.success(t('common.success'))
    await getDetail()
  } catch {}
}

/** 确认退款 */
async function refund() {
  try {
    await message.confirm('是否确认退款？')
    await refundAfterSale(detailData.value.id!)
    // 提示成功
    message.success(t('common.success'))
    await getDetail()
  } catch {}
}

/** 关闭 tag */
function close() {
  delView(unref(currentRoute))
  push({ name: 'TradeAfterSale' })
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <ContentWrap>
    <!-- 订单信息 -->
    <el-descriptions title="订单信息">
      <el-descriptions-item label="订单号: ">{{ detailData.orderNo }}</el-descriptions-item>
      <el-descriptions-item label="配送方式: ">
        <DictTag :type="DICT_TYPE.TRADE_DELIVERY_TYPE" :value="detailData.order?.deliveryType!" />
      </el-descriptions-item>
      <el-descriptions-item label="订单类型: ">
        <DictTag :type="DICT_TYPE.TRADE_ORDER_TYPE" :value="detailData.order?.type!" />
      </el-descriptions-item>
      <el-descriptions-item label="收货人: ">
        {{ detailData.order?.receiverName }}
      </el-descriptions-item>
      <el-descriptions-item label="买家留言: ">
        {{ detailData.order?.userRemark }}
      </el-descriptions-item>
      <el-descriptions-item label="订单来源: ">
        <DictTag :type="DICT_TYPE.TERMINAL" :value="detailData.order?.terminal!" />
      </el-descriptions-item>
      <el-descriptions-item label="联系电话: ">
        {{ detailData.order?.receiverMobile }}
      </el-descriptions-item>
      <el-descriptions-item label="商家备注: ">{{ detailData.order?.remark }}</el-descriptions-item>
      <el-descriptions-item label="支付单号: ">
        {{ detailData.order?.payOrderId }}
      </el-descriptions-item>
      <el-descriptions-item label="付款方式: ">
        <DictTag :type="DICT_TYPE.PAY_CHANNEL_CODE" :value="detailData.order?.payChannelCode!" />
      </el-descriptions-item>
      <el-descriptions-item label="买家: ">{{ detailData?.user?.nickname }}</el-descriptions-item>
    </el-descriptions>

    <!-- 售后信息 -->
    <el-descriptions title="售后信息">
      <el-descriptions-item label="退款编号: ">{{ detailData.no }}</el-descriptions-item>
      <el-descriptions-item label="申请时间: ">
        {{ formatDateTime(detailData.auditTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="售后类型: ">
        <DictTag :type="DICT_TYPE.TRADE_AFTER_SALE_TYPE" :value="detailData.type!" />
      </el-descriptions-item>
      <el-descriptions-item label="售后方式: ">
        <DictTag :type="DICT_TYPE.TRADE_AFTER_SALE_WAY" :value="detailData.way!" />
      </el-descriptions-item>
      <el-descriptions-item label="退款金额: ">
        {{ formatFenToYuan(detailData.refundPrice!) }}
      </el-descriptions-item>
      <el-descriptions-item label="退款原因: ">{{ detailData.applyReason }}</el-descriptions-item>
      <el-descriptions-item label="补充描述: ">
        {{ detailData.applyDescription }}
      </el-descriptions-item>
      <el-descriptions-item label="凭证图片: ">
        <el-image
          v-for="(item, index) in detailData.applyPicUrls || []"
          :key="index"
          :src="item"
          :preview-src-list="detailData.applyPicUrls || []"
          class="mr-10px h-60px w-60px"
          preview-teleported
        />
      </el-descriptions-item>
    </el-descriptions>

    <!-- 退款状态 -->
    <el-descriptions :column="1" title="退款状态">
      <el-descriptions-item label="退款状态: ">
        <DictTag :type="DICT_TYPE.TRADE_AFTER_SALE_STATUS" :value="detailData.status!" />
      </el-descriptions-item>
      <el-descriptions-item label-class-name="no-colon">
        <el-button
          v-if="detailData.status === 10"
          v-hasPermi="['trade:after-sale:agree']"
          type="primary"
          @click="agree"
        >
          同意售后
        </el-button>
        <el-button
          v-if="detailData.status === 10"
          v-hasPermi="['trade:after-sale:disagree']"
          type="primary"
          @click="disagree"
        >
          拒绝售后
        </el-button>
        <el-button
          v-if="detailData.status === 30"
          v-hasPermi="['trade:after-sale:receive']"
          type="primary"
          @click="receive"
        >
          确认收货
        </el-button>
        <el-button
          v-if="detailData.status === 30"
          v-hasPermi="['trade:after-sale:receive']"
          type="primary"
          @click="refuse"
        >
          拒绝收货
        </el-button>
        <el-button
          v-if="detailData.status === 40"
          v-hasPermi="['trade:after-sale:refund']"
          type="primary"
          @click="refund"
        >
          确认退款
        </el-button>
      </el-descriptions-item>
      <el-descriptions-item>
        <template #label><span style="color: red">提醒: </span></template>
        如果未发货，请点击同意退款给买家。<br />
        如果实际已发货，请主动与买家联系。<br />
        如果订单整体退款后，优惠券和余额会退还给买家.
      </el-descriptions-item>
    </el-descriptions>

    <!-- 商品信息 -->
    <el-descriptions title="商品信息">
      <el-descriptions-item labelClassName="no-colon">
        <el-row :gutter="20">
          <el-col :span="15">
            <el-table v-if="detailData.orderItem" :data="[detailData.orderItem]" border>
              <el-table-column label="商品" prop="spuName" width="auto">
                <template #default="{ row }">
                  {{ row.spuName }}
                  <el-tag
                    v-for="property in row.properties"
                    :key="property.propertyId"
                    class="mr-10px"
                  >
                    {{ property.propertyName }}: {{ property.valueName }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="商品原价" prop="price" width="150">
                <template #default="{ row }">{{ formatFenToYuan(row.price) }} 元</template>
              </el-table-column>
              <el-table-column label="数量" prop="count" width="100" />
              <el-table-column label="合计" prop="payPrice" width="150">
                <template #default="{ row }">{{ formatFenToYuan(row.payPrice) }} 元</template>
              </el-table-column>
            </el-table>
          </el-col>
          <el-col :span="10" />
        </el-row>
      </el-descriptions-item>
    </el-descriptions>

    <!-- 操作日志 -->
    <el-descriptions title="售后日志">
      <el-descriptions-item labelClassName="no-colon">
        <el-timeline>
          <el-timeline-item
            v-for="saleLog in detailData.logs"
            :key="saleLog.id"
            :timestamp="formatDateTime(saleLog.createTime)"
            placement="top"
          >
            <div class="el-timeline-right-content">
              <span>{{ saleLog.content }}</span>
            </div>
            <template #dot>
              <span
                :style="{ backgroundColor: getUserTypeColor(saleLog.userType ?? 0) }"
                class="dot-node-style"
              >
                {{ getDictLabel(DICT_TYPE.USER_TYPE, saleLog.userType ?? 0)[0] || '系' }}
              </span>
            </template>
          </el-timeline-item>
        </el-timeline>
      </el-descriptions-item>
    </el-descriptions>
  </ContentWrap>

  <!-- 拒绝售后弹窗 -->
  <UpdateAuditReasonForm ref="updateAuditReasonFormRef" @success="getDetail" />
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
    align-items: center;
    min-height: 30px;
    padding: 10px;
    background-color: var(--app-content-bg-color);

    &::before {
      position: absolute;
      top: 10px;
      left: 13px;
      border-color: transparent var(--app-content-bg-color) transparent transparent; /* 尖角颜色，左侧朝向 */
      border-style: solid;
      border-width: 8px; /* 调整尖角大小 */
      content: '';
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
