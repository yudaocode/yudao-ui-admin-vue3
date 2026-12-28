<!-- 转账单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { PayTransferPageReqVO, PayTransferRespVO } from '@/api/pay/transfer'

import { exportTransfer, getTransferPage } from '@/api/pay/transfer'
import { formatFenToYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import TransferDetail from './modules/detail.vue'

defineOptions({ name: 'PayTransfer' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<PayTransferRespVO[]>([])
const queryParams = reactive<PayTransferPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  appId: undefined,
  channelCode: undefined,
  merchantOrderId: undefined,
  status: undefined,
  userName: undefined,
  userAccount: undefined,
  channelTransferNo: undefined,
  createTime: [] as string[]
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const detailRef = ref<InstanceType<typeof TransferDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTransferPage(queryParams)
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

/** 查看转账单详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 导出转账单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportTransfer(queryParams)
    download.excel(data, '转账单.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <!-- 搜索 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="转账单号" prop="no">
        <ElInput
          v-model="queryParams.no"
          placeholder="请输入转账单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="转账渠道" prop="channelCode">
        <ElSelect
          v-model="queryParams.channelCode"
          placeholder="请选择支付渠道"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.PAY_CHANNEL_CODE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="商户单号" prop="merchantOrderId">
        <ElInput
          v-model="queryParams.merchantOrderId"
          placeholder="请输入商户单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="转账状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择转账状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.PAY_TRANSFER_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="收款人姓名" prop="userName">
        <ElInput
          v-model="queryParams.userName"
          placeholder="请输入收款人姓名"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="收款人账号" prop="userAccount">
        <ElInput
          v-model="queryParams.userAccount"
          placeholder="请输入收款人账号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="渠道单号" prop="channelTransferNo">
        <ElInput
          v-model="queryParams.channelTransferNo"
          placeholder="渠道单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['pay:transfer:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="编号" align="center" prop="id" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="支付应用" align="center" prop="appName" min-width="100" />
      <ElTableColumn label="转账金额" align="center" prop="price">
        <template #default="scope">
          <span>￥{{ formatFenToYuan(scope.row.price) }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="转账状态" align="center" prop="status" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PAY_TRANSFER_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="订单号" align="left" width="300">
        <template #default="scope">
          <p class="transfer-font">
            <ElTag size="small"> 商户</ElTag>
            {{ scope.row.merchantTransferId }}
          </p>
          <p class="transfer-font" v-if="scope.row.no">
            <ElTag size="small" type="warning">转账</ElTag>
            {{ scope.row.no }}
          </p>
          <p class="transfer-font" v-if="scope.row.channelTransferNo">
            <ElTag size="small" type="success">渠道</ElTag>
            {{ scope.row.channelTransferNo }}
          </p>
        </template>
      </ElTableColumn>
      <ElTableColumn label="收款人姓名" align="center" prop="userName" width="120" />
      <ElTableColumn label="收款账号" align="left" prop="userAccount" width="200" />
      <ElTableColumn label="转账标题" align="center" prop="subject" width="120" />
      <ElTableColumn label="转账渠道" align="center" prop="channelCode">
        <template #default="scope">
          <DictTag
            v-if="scope.row.channelCode"
            :type="DICT_TYPE.PAY_CHANNEL_CODE"
            :value="scope.row.channelCode"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="转账成功时间"
        align="center"
        prop="successTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDetail(scope.row.id)"
            v-hasPermi="['pay:transfer:query']"
          >
            详情
          </ElButton>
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
    <!-- 详情弹窗 -->
    <TransferDetail ref="detailRef" />
  </ContentWrap>
</template>

<style scoped>
.transfer-font {
  padding: 2px 0;
  font-size: 12px;
}
</style>
