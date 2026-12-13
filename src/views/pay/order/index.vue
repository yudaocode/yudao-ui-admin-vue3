<!-- 支付订单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { PayOrderPageItemRespVO, PayOrderPageReqVO } from '@/api/pay/order'

import { exportOrder, getOrderPage } from '@/api/pay/order'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { PayAppSelect } from '@/views/pay/app/components'

import OrderDetail from './modules/detail.vue'

defineOptions({ name: 'PayOrder' })

const message = useMessage()

const loading = ref(false)
const total = ref(0)
const list = ref<PayOrderPageItemRespVO[]>([])
const queryParams = reactive<PayOrderPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  appId: undefined,
  channelCode: undefined,
  merchantOrderId: undefined,
  channelOrderNo: undefined,
  no: undefined,
  status: undefined,
  createTime: [] as string[]
})
const queryFormRef = ref<FormInstance>()
const appSelectRef = ref<InstanceType<typeof PayAppSelect>>()
const exportLoading = ref(false)
const detailRef = ref<InstanceType<typeof OrderDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getOrderPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 查看支付订单详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 导出支付订单 */
async function handleExport() {
  try {
    await message.exportConfirm()
    exportLoading.value = true
    // 发起导出
    const data = await exportOrder(queryParams)
    download.excel(data, '支付订单.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 加载支付应用选项
  await appSelectRef.value?.loadAppList()
})
</script>

<template>
  <doc-alert title="支付宝支付接入" url="https://doc.iocoder.cn/pay/alipay-pay-demo/" />
  <doc-alert title="微信公众号支付接入" url="https://doc.iocoder.cn/pay/wx-pub-pay-demo/" />
  <doc-alert title="微信小程序支付接入" url="https://doc.iocoder.cn/pay/wx-lite-pay-demo/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="应用编号" prop="appId">
        <PayAppSelect ref="appSelectRef" v-model="queryParams.appId" />
      </el-form-item>
      <el-form-item label="支付渠道" prop="channelCode">
        <el-select
          v-model="queryParams.channelCode"
          placeholder="请选择支付渠道"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getStringDictOptions(DICT_TYPE.PAY_CHANNEL_CODE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="商户单号" prop="merchantOrderId">
        <el-input
          v-model="queryParams.merchantOrderId"
          placeholder="请输入商户单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="支付单号" prop="no">
        <el-input
          v-model="queryParams.no"
          placeholder="请输入支付单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="渠道单号" prop="channelOrderNo">
        <el-input
          v-model="queryParams.channelOrderNo"
          placeholder="请输入渠道单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="支付状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择支付状态"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.PAY_ORDER_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['pay:order:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="支付金额" align="center" prop="price" width="100">
        <template #default="scope"> ￥{{ (scope.row.price! / 100).toFixed(2) }} </template>
      </el-table-column>
      <el-table-column label="退款金额" align="center" prop="refundPrice" width="100">
        <template #default="scope"> ￥{{ (scope.row.refundPrice! / 100).toFixed(2) }} </template>
      </el-table-column>
      <el-table-column label="手续金额" align="center" prop="channelFeePrice" width="100">
        <template #default="scope">
          ￥{{ (scope.row.channelFeePrice! / 100).toFixed(2) }}
        </template>
      </el-table-column>
      <el-table-column label="订单号" align="left" width="300">
        <template #default="scope">
          <p class="order-font">
            <el-tag size="small"> 商户</el-tag> {{ scope.row.merchantOrderId }}
          </p>
          <p class="order-font" v-if="scope.row.no">
            <el-tag size="small" type="warning">支付</el-tag> {{ scope.row.no }}
          </p>
          <p class="order-font" v-if="scope.row.channelOrderNo">
            <el-tag size="small" type="success">渠道</el-tag> {{ scope.row.channelOrderNo }}
          </p>
        </template>
      </el-table-column>
      <el-table-column label="支付状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PAY_ORDER_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="支付渠道" align="center" prop="channelCode" width="140">
        <template #default="scope">
          <DictTag
            v-if="scope.row.channelCode"
            :type="DICT_TYPE.PAY_CHANNEL_CODE"
            :value="scope.row.channelCode"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="支付时间"
        align="center"
        prop="successTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="支付应用" align="center" prop="appName" width="100" />
      <el-table-column label="商品标题" align="center" prop="subject" width="180" />
      <el-table-column label="操作" align="center" fixed="right">
        <template #default="scope">
          <el-button
            type="primary"
            link
            @click="handleDetail(scope.row.id)"
            v-hasPermi="['pay:order:query']"
          >
            详情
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
  </ContentWrap>

  <!-- 详情弹窗 -->
  <OrderDetail ref="detailRef" @success="handleRefresh" />
</template>

<style>
.order-font {
  padding: 2px 0;
  font-size: 12px;
}
</style>
