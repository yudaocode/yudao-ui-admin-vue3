<!-- 回调通知列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { PayNotifyTaskPageReqVO, PayNotifyTaskRespVO } from '@/api/pay/notify'

import { getNotifyTaskPage } from '@/api/pay/notify'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { PayAppSelect } from '@/views/pay/app/components'

import NotifyDetail from './modules/detail.vue'

defineOptions({ name: 'PayNotify' })

const loading = ref(true)
const total = ref(0)
const list = ref<PayNotifyTaskRespVO[]>([])
const queryParams = reactive<PayNotifyTaskPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  appId: undefined,
  type: undefined,
  dataId: undefined,
  status: undefined,
  merchantOrderId: undefined,
  merchantRefundId: undefined,
  merchantTransferId: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const appSelectRef = ref<InstanceType<typeof PayAppSelect>>()
const detailRef = ref<InstanceType<typeof NotifyDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getNotifyTaskPage(queryParams)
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

/** 查看回调通知详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 加载支付应用选项
  await appSelectRef.value?.loadAppList()
})
</script>

<template>
  <doc-alert title="支付功能开启" url="https://doc.iocoder.cn/pay/build/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="应用编号" prop="appId">
        <PayAppSelect ref="appSelectRef" v-model="queryParams.appId" filterable />
      </ElFormItem>
      <ElFormItem label="通知类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择通知类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.PAY_NOTIFY_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="关联编号" prop="dataId">
        <ElInput
          v-model="queryParams.dataId"
          placeholder="请输入关联编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="通知状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择通知状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.PAY_NOTIFY_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="商户订单编号" prop="merchantOrderId">
        <ElInput
          v-model="queryParams.merchantOrderId"
          placeholder="请输入商户订单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="商户退款编号" prop="merchantRefundId">
        <ElInput
          v-model="queryParams.merchantRefundId"
          placeholder="请输入商户退款编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="商户转账编号" prop="merchantTransferId">
        <ElInput
          v-model="queryParams.merchantTransferId"
          placeholder="请输入商户转账编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          style="width: 240px"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="任务编号" align="center" prop="id" />
      <ElTableColumn label="应用编号" align="center" prop="appName" />
      <ElTableColumn label="商户单信息" align="center" prop="merchant">
        <template #default="scope">
          <div v-if="scope.row.merchantOrderId">
            <div>商户订单编号：{{ scope.row.merchantOrderId }}</div>
          </div>
          <div v-if="scope.row.merchantRefundId">
            <div>商户退款编号：{{ scope.row.merchantRefundId }}</div>
          </div>
          <div v-if="scope.row.merchantTransferId">
            <div>商户转账编号：{{ scope.row.merchantTransferId }}</div>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="通知类型" align="center" prop="type">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PAY_NOTIFY_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="关联编号" align="center" prop="dataId" />
      <ElTableColumn label="通知状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PAY_NOTIFY_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="最后通知时间"
        align="center"
        prop="lastExecuteTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        label="下次通知时间"
        align="center"
        prop="nextNotifyTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="通知次数" align="center" prop="notifyTimes">
        <template #default="scope">
          <ElTag size="small" type="success">
            {{ scope.row.notifyTimes }} / {{ scope.row.maxNotifyTimes }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDetail(scope.row.id)"
            v-hasPermi="['pay:notify:query']"
          >
            查看详情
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
  </ContentWrap>

  <!-- 详情弹窗 -->
  <NotifyDetail ref="detailRef" />
</template>
