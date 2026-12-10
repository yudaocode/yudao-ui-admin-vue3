<!-- 核销订单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { DeliveryPickUpStoreSimpleRespVO } from '@/api/mall/trade/delivery/pick-up-store'
import type {
  TradeOrderDetailRespVO,
  TradeOrderPageReqVO,
  TradeOrderSummaryRespVO
} from '@/api/mall/trade/order'

import { getSimpleDeliveryPickUpStoreList } from '@/api/mall/trade/delivery/pick-up-store'
import { getOrderPage, getOrderSummary } from '@/api/mall/trade/order'
import { SummaryCard } from '@/components/SummaryCard'
import { fenToYuan, floatToFixed2 } from '@/utils'
import { getCurrentUserId } from '@/utils/auth'
import { DeliveryTypeEnum } from '@/utils/constants'
import { DICT_TYPE } from '@/utils/dict'
import { fenToYuanFormat } from '@/utils/formatter'
import { dateFormatter } from '@/utils/formatTime'

import OrderPickUpForm from './modules/pick-up-form.vue'

type SerialReader = ReadableStreamDefaultReader<Uint8Array>
type SerialPort = {
  readable: ReadableStream<Uint8Array>
  open: (options: SerialOptions) => Promise<void>
  close: () => Promise<void>
}
type SerialOptions = {
  baudRate: number
  dataBits?: number
  stopBits?: number
}
type SerialNavigator = Navigator & {
  serial: {
    requestPort: () => Promise<SerialPort>
    getPorts: () => Promise<SerialPort[]>
  }
}
/** 自提门店为单选，按单值提交（后端 List<Long> 参数可绑定单值） */
type PickUpOrderQueryParams = Omit<TradeOrderPageReqVO, 'pickUpStoreIds'> & {
  pickUpStoreIds?: number
}

defineOptions({ name: 'PickUpOrder' })

const message = useMessage()

const INIT_QUERY_PARAMS: PickUpOrderQueryParams = {
  // 页数
  pageNo: 1,
  // 每页显示数量
  pageSize: 10,
  // 创建时间
  createTime: undefined,
  // 配送方式
  deliveryType: DeliveryTypeEnum.PICK_UP.type,
  // 自提门店
  pickUpStoreIds: -1
}

const port = ref<SerialPort>()
const ports = ref<SerialPort[]>([])
const reader = ref<SerialReader>()

const loading = ref(true)
const total = ref(2)
const list = ref<TradeOrderDetailRespVO[]>([])
const queryFormRef = ref<FormInstance>()
const queryParams = ref({ ...INIT_QUERY_PARAMS })
const queryType = reactive({ queryParam: 'no' }) // 订单搜索类型 queryParam
const summary = ref<TradeOrderSummaryRespVO>() // 订单统计数据
const pickUpStoreList = ref<DeliveryPickUpStoreSimpleRespVO[]>([])
const pickUpForm = ref<InstanceType<typeof OrderPickUpForm>>()

const serialPort = ref(false) // 是否连接扫码枪
const isUse = ref(true) // 是否可核销

const dynamicSearchList = ref([
  { value: 'no', label: '订单号' },
  { value: 'userId', label: '用户 UID' },
  { value: 'userNickname', label: '用户昵称' },
  { value: 'userMobile', label: '用户电话' }
]) // 订单聚合搜索 select 类型配置（动态搜索）

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    // 统计
    summary.value = await getOrderSummary(unref(queryParams) as unknown as TradeOrderPageReqVO)
    // 分页
    const data = await getOrderPage(unref(queryParams) as unknown as TradeOrderPageReqVO)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.value.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  queryParams.value = { ...INIT_QUERY_PARAMS }
  if (pickUpStoreList.value.length > 0) {
    queryParams.value.pickUpStoreIds = pickUpStoreList.value[0].id!
  }
  handleQuery()
}

/**
 * 聚合搜索切换查询对象时触发
 * @param val
 */
function inputChangeSelect(val: string) {
  dynamicSearchList.value
    .filter((item) => item.value !== val)
    ?.forEach((item) => {
      // 清除集合搜索无用属性
      if (queryParams.value.hasOwnProperty(item.value)) {
        delete queryParams.value[item.value]
      }
    })
}

/** 加载当前用户可核销的自提门店 */
async function getPickUpStoreList() {
  pickUpStoreList.value = await getSimpleDeliveryPickUpStoreList()
  // 移除自己无法核销的门店
  const userId = getCurrentUserId()
  pickUpStoreList.value = pickUpStoreList.value.filter((item) =>
    item.verifyUserIds?.includes(userId)
  )
}

/** 显示核销表单 */
function handlePickup() {
  pickUpForm.value!.open()
}

/** 连接扫码枪 */
async function connectToSerialPort() {
  try {
    // 判断浏览器支持串口通信
    if ('serial' in navigator) {
      const serial = (navigator as SerialNavigator).serial
      // 提示用户选择一个串口
      port.value = await serial.requestPort()
      // 获取用户之前授予该网站访问权限的所有串口。
      ports.value = await serial.getPorts()
    } else {
      message.error('浏览器不支持扫码枪连接，请更换浏览器重试')
      return
    }

    // console.log(port.value, ports.value);
    // console.log(port.value)
    // 等待串口打开
    await port.value.open({ baudRate: 9600, dataBits: 8, stopBits: 2 })

    // console.log(typeof port.value);
    message.success('成功连接扫码枪')
    serialPort.value = true
    // readData(port.value);
    readData()
  } catch (error) {
    // 处理连接串口出错的情况
    console.log('Error connecting to serial port:', error)
  }
}

/** 监听扫码枪输入 */
async function readData() {
  if (!port.value) {
    return
  }
  reader.value = port.value.readable.getReader()
  let data = '' //扫码数据
  // 监听来自串口的数据
  while (true) {
    const { value, done } = await reader.value.read()
    if (done) {
      // 允许稍后关闭串口
      reader.value.releaseLock()
      break
    }
    // 获取发送的数据
    const serialData = new TextDecoder().decode(value)
    data = `${data}${serialData}`
    if (serialData.includes('\r')) {
      //读取结束
      let codeData = data.replace('\r', '')
      data = '' //清空下次读取不会叠加
      console.log(`二维码数据:${codeData}`)
      //处理拿到数据逻辑
      pickUpForm.value!.open(codeData)
    }
  }
}

/** 断开扫码枪 */
async function cutPort() {
  if (port.value) {
    await reader.value?.cancel()
    await port.value.close()
    port.value = undefined
    console.log('断开扫码枪连接')
    message.success('已成功断开扫码枪连接')
    serialPort.value = false
  } else {
    message.warning('请先连接或打开扫码枪')
  }
}

/** 初始化 */
onMounted(async () => {
  await getPickUpStoreList()
  if (pickUpStoreList.value.length === 0) {
    message.error('当前登录人没绑定任何自提点')
    loading.value = false
    isUse.value = true
    return
  }

  // 查询
  queryParams.value.pickUpStoreIds = pickUpStoreList.value[0].id!
  isUse.value = false
  await handleRefresh()
})
</script>

<template>
  <DocAlert title="【交易】交易订单" url="https://doc.iocoder.cn/mall/trade-order/" />
  <DocAlert title="【交易】购物车" url="https://doc.iocoder.cn/mall/trade-cart/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-280px"
          end-placeholder="自定义时间"
          start-placeholder="自定义时间"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </el-form-item>
      <el-form-item label="自提门店" prop="pickUpStoreIds">
        <el-select
          v-model="queryParams.pickUpStoreIds"
          class="!w-280px"
          placeholder="全部"
          @change="handleQuery"
        >
          <el-option
            v-for="item in pickUpStoreList"
            :key="item.id"
            :label="item.name"
            :value="item.id!"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="聚合搜索">
        <el-input
          v-show="true"
          v-model="queryParams[queryType.queryParam]"
          class="!w-280px"
          clearable
          placeholder="请输入"
          :type="queryType.queryParam === 'userId' ? 'number' : 'text'"
        >
          <template #prepend>
            <el-select
              v-model="queryType.queryParam"
              class="!w-110px"
              placeholder="全部"
              @change="inputChangeSelect"
            >
              <el-option
                v-for="dict in dynamicSearchList"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </el-button>
        <el-button @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </el-button>
        <el-button
          @click="handlePickup"
          type="success"
          plain
          v-hasPermi="['trade:order:pick-up']"
          :disabled="isUse"
        >
          <Icon class="mr-5px" icon="ep:check" />
          核销
        </el-button>
        <el-button type="primary" @click="connectToSerialPort" :disabled="serialPort || isUse">
          连接扫描枪
        </el-button>
        <el-button type="danger" @click="cutPort" :disabled="!serialPort || isUse">
          断开扫描枪
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 统计卡片 -->
  <el-row :gutter="16" class="summary">
    <el-col :sm="6" :xs="12" v-loading="loading">
      <SummaryCard
        title="订单数量"
        icon="icon-park-outline:transaction-order"
        icon-color="bg-blue-100"
        icon-bg-color="text-blue-500"
        :value="summary?.orderCount || 0"
      />
    </el-col>
    <el-col :sm="6" :xs="12" v-loading="loading">
      <SummaryCard
        title="订单金额"
        icon="streamline:money-cash-file-dollar-common-money-currency-cash-file"
        icon-color="bg-purple-100"
        icon-bg-color="text-purple-500"
        prefix="￥"
        :decimals="2"
        :value="Number(fenToYuan(summary?.orderPayPrice || 0))"
      />
    </el-col>
    <el-col :sm="6" :xs="12" v-loading="loading">
      <SummaryCard
        title="退款单数"
        icon="heroicons:receipt-refund"
        icon-color="bg-yellow-100"
        icon-bg-color="text-yellow-500"
        :value="summary?.afterSaleCount || 0"
      />
    </el-col>
    <el-col :sm="6" :xs="12" v-loading="loading">
      <SummaryCard
        title="退款金额"
        icon="ri:refund-2-line"
        icon-color="bg-green-100"
        icon-bg-color="text-green-500"
        prefix="￥"
        :decimals="2"
        :value="Number(fenToYuan(summary?.afterSalePrice || 0))"
      />
    </el-col>
  </el-row>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="订单号" align="center" prop="no" min-width="180" />
      <el-table-column label="用户信息" align="center" prop="user.nickname" min-width="80" />
      <el-table-column
        label="推荐人信息"
        align="center"
        prop="brokerageUser.nickname"
        min-width="100"
      />
      <el-table-column label="商品信息" align="center" prop="spuName" min-width="300">
        <template #default="{ row }">
          <div class="flex items-center" v-for="item in row.items" :key="item.id">
            <el-image
              :src="item.picUrl"
              class="mr-10px h-30px w-30px flex-shrink-0"
              :preview-src-list="[item.picUrl]"
              preview-teleported
            />
            <span class="mr-10px">{{ item.spuName }}</span>
            <div class="flex flex-col flex-wrap gap-1">
              <el-tag
                v-for="property in item.properties"
                :key="property.propertyId"
                class="mr-10px"
              >
                {{ property.propertyName }}: {{ property.valueName }}
              </el-tag>
              <span>{{ floatToFixed2(item.price) }} 元 x {{ item.count }}</span>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column
        label="实付金额(元)"
        align="center"
        prop="payPrice"
        min-width="110"
        :formatter="fenToYuanFormat"
      />
      <el-table-column label="核销员" align="center" prop="storeStaffName" min-width="70" />
      <el-table-column label="核销门店" align="center" prop="pickUpStoreId" min-width="80">
        <template #default="{ row }">
          {{ pickUpStoreList.find((p) => p.id === row.pickUpStoreId)?.name }}
        </template>
      </el-table-column>
      <el-table-column label="支付状态" align="center" prop="payStatus" min-width="80">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="row.payStatus || false" />
        </template>
      </el-table-column>
      <el-table-column align="center" label="订单状态" prop="status" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TRADE_ORDER_STATUS" :value="row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="下单时间"
        align="center"
        prop="createTime"
        min-width="170"
        :formatter="dateFormatter"
      />
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 核销弹窗 -->
  <OrderPickUpForm ref="pickUpForm" @success="handleRefresh" />
</template>

<style lang="scss" scoped>
:deep(.order-table-col > .cell) {
  padding: 0;
}

.summary {
  .el-col {
    margin-bottom: 1rem;
  }
}
</style>
