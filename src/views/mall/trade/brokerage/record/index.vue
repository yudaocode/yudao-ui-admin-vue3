<!-- 分销佣金记录列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type {
  BrokerageRecordPageReqVO,
  BrokerageRecordRespVO
} from '@/api/mall/trade/brokerage/record'

import { getBrokerageRecordPage } from '@/api/mall/trade/brokerage/record'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { fenToYuanFormatter } from '@/utils'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'TradeBrokerageRecord' })

const loading = ref(true)
const total = ref(0)
const list = ref<BrokerageRecordRespVO[]>([])
const queryParams = reactive<BrokerageRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  bizType: undefined,
  status: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getBrokerageRecordPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value!.resetFields()
  handleQuery()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【交易】分销返佣" url="https://doc.iocoder.cn/mall/trade-brokerage/" />

  <ContentWrap>
    <!-- 搜索 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="用户编号" prop="userId">
        <ElInput
          v-model="queryParams.userId"
          placeholder="请输入用户编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="业务类型" prop="bizType">
        <ElSelect
          v-model="queryParams.bizType"
          placeholder="请选择业务类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BROKERAGE_RECORD_BIZ_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BROKERAGE_RECORD_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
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
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="编号" align="center" prop="id" min-width="60" />
      <ElTableColumn label="用户编号" align="center" prop="userId" min-width="80" />
      <ElTableColumn label="头像" align="center" prop="userAvatar" width="70px">
        <template #default="scope">
          <ElAvatar :src="scope.row.userAvatar" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="昵称" align="center" prop="userNickname" min-width="80px" />
      <ElTableColumn label="业务类型" align="center" prop="bizType" min-width="85">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.BROKERAGE_RECORD_BIZ_TYPE" :value="scope.row.bizType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="业务编号" align="center" prop="bizId" min-width="80" />
      <ElTableColumn label="标题" align="center" prop="title" min-width="110" />
      <ElTableColumn
        label="金额"
        align="center"
        prop="price"
        min-width="60"
        :formatter="fenToYuanFormatter"
      />
      <ElTableColumn label="说明" align="center" prop="description" min-width="120" />
      <ElTableColumn label="状态" align="center" prop="status" min-width="85">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.BROKERAGE_RECORD_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="解冻时间"
        align="center"
        prop="unfreezeTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
