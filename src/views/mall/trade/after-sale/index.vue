<!-- 售后退款列表页 -->
<script lang="ts" setup>
import type { FormInstance, TabsPaneContext } from 'element-plus'

import type { AfterSalePageReqVO, AfterSaleRespPageItemVO } from '@/api/mall/trade/after-sale'

import { getAfterSalePage } from '@/api/mall/trade/after-sale'
import { createImageViewer } from '@/components/image-viewer'
import { cloneDeep, formatFenToYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'TradeAfterSale' })

const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<AfterSaleRespPageItemVO[]>([])
const statusTabs = ref([
  {
    label: '全部',
    value: '0'
  }
])
const queryFormRef = ref<FormInstance>()
const queryParams = reactive<Omit<AfterSalePageReqVO, 'status'> & { status?: string }>({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  status: '0',
  orderNo: undefined,
  spuName: undefined,
  createTime: [],
  way: undefined,
  type: undefined
}) // status 为状态 Tab 的 name（字符串），"0" 表示全部、查询时剔除

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = cloneDeep(queryParams)
    // 处理掉全部的状态，不传就是全部
    const queryData = data.status === '0' ? (({ status: _status, ...rest }) => rest)(data) : data
    // 执行查询
    const res = await getAfterSalePage(queryData as AfterSalePageReqVO)
    list.value = res.list as AfterSaleRespPageItemVO[]
    total.value = res.total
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
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 切换状态 Tab */
async function tabClick(tab: TabsPaneContext) {
  if (tab.paneName === undefined) {
    return
  }
  queryParams.status = String(tab.paneName)
  await handleQuery()
}

/** 处理退款 */
function openAfterSaleDetail(id: number) {
  push({ name: 'TradeAfterSaleDetail', params: { id } })
}

/** 查看订单详情 */
function openOrderDetail(id: number) {
  push({ name: 'TradeOrderDetail', params: { id } })
}

/** 商品图预览 */
function imagePreview(imgUrl: string) {
  createImageViewer({
    urlList: [imgUrl]
  })
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 设置 statuses 过滤
  for (const dict of getStringDictOptions(DICT_TYPE.TRADE_AFTER_SALE_STATUS)) {
    statusTabs.value.push({
      label: dict.label,
      value: dict.value
    })
  }
})
</script>

<template>
  <DocAlert title="【交易】售后退款" url="https://doc.iocoder.cn/mall/trade-aftersale/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm ref="queryFormRef" :inline="true" :model="queryParams" label-width="68px">
      <ElFormItem label="商品名称" prop="spuName">
        <ElInput
          v-model="queryParams.spuName"
          class="!w-280px"
          clearable
          placeholder="请输入商品 SPU 名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="退款编号" prop="no">
        <ElInput
          v-model="queryParams.no"
          class="!w-280px"
          clearable
          placeholder="请输入退款编号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="订单编号" prop="orderNo">
        <ElInput
          v-model="queryParams.orderNo"
          class="!w-280px"
          clearable
          placeholder="请输入订单编号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="售后状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-280px"
          clearable
          placeholder="请选择售后状态"
        >
          <ElOption label="全部" value="0" />
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.TRADE_AFTER_SALE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="售后方式" prop="way">
        <ElSelect v-model="queryParams.way" class="!w-280px" clearable placeholder="请选择售后方式">
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.TRADE_AFTER_SALE_WAY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="售后类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          class="!w-280px"
          clearable
          placeholder="请选择售后类型"
        >
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.TRADE_AFTER_SALE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-280px"
          end-placeholder="自定义时间"
          start-placeholder="自定义时间"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <ContentWrap>
    <ElTabs v-model="queryParams.status" @tab-click="tabClick">
      <ElTabPane
        v-for="item in statusTabs"
        :key="item.label"
        :label="item.label"
        :name="item.value"
      />
    </ElTabs>
    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn align="center" label="退款编号" min-width="200" prop="no" />
      <ElTableColumn align="center" label="订单编号" min-width="200" prop="orderNo">
        <template #default="{ row }">
          <ElButton link type="primary" @click="openOrderDetail(row.orderId)">
            {{ row.orderNo }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="商品信息" min-width="600" prop="spuName">
        <template #default="{ row }">
          <div class="flex items-center">
            <ElImage
              :src="row.picUrl"
              class="mr-10px h-30px w-30px"
              @click="imagePreview(row.picUrl)"
            />
            <span class="mr-10px">{{ row.spuName }}</span>
            <ElTag v-for="property in row.properties" :key="property.propertyId" class="mr-10px">
              {{ property.propertyName }}: {{ property.valueName }}
            </ElTag>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="订单金额" min-width="120" prop="refundPrice">
        <template #default="scope">
          <span>{{ formatFenToYuan(scope.row.refundPrice) }} 元</span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="买家" prop="user.nickname" />
      <ElTableColumn align="center" label="申请时间" prop="createTime" width="180">
        <template #default="scope">
          <span>{{ formatDateTime(scope.row.createTime) }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="售后状态" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.TRADE_AFTER_SALE_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="售后方式">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.TRADE_AFTER_SALE_WAY" :value="scope.row.way" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="160">
        <template #default="{ row }">
          <ElButton link type="primary" @click="openAfterSaleDetail(row.id)">处理退款</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
