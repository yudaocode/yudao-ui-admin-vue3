<!-- 推广订单列表 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  BrokerageRecordPageReqVO,
  BrokerageRecordRespVO
} from '@/api/mall/trade/brokerage/record'

import { getBrokerageRecordPage } from '@/api/mall/trade/brokerage/record'
import { DICT_TYPE, BrokerageRecordBizTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { fenToYuanFormatter } from '@/utils'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'BrokerageOrderListDialog' })

const dialogVisible = ref(false)
const loading = ref(true)
const total = ref(0)
const list = ref<BrokerageRecordRespVO[]>([])
const queryParams = reactive<BrokerageRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  bizType: BrokerageRecordBizTypeEnum.ORDER.type,
  sourceUserLevel: 0,
  createTime: [],
  status: undefined
})
const queryFormRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(userId: any) {
  dialogVisible.value = true
  queryParams.userId = userId
  handleReset()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    // 处理全部的情况
    const data = await getBrokerageRecordPage({
      ...queryParams,
      sourceUserLevel: queryParams.sourceUserLevel === 0 ? undefined : queryParams.sourceUserLevel
    })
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
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="推广订单列表" width="75%">
    <ContentWrap>
      <!-- 搜索 -->
      <ElForm
        ref="queryFormRef"
        :inline="true"
        :model="queryParams"
        class="-mb-15px"
        label-width="85px"
      >
        <ElFormItem label="用户类型" prop="sourceUserLevel">
          <ElRadioGroup v-model="queryParams.sourceUserLevel" @change="handleQuery">
            <ElRadioButton :value="0">全部</ElRadioButton>
            <ElRadioButton :value="1">一级推广人</ElRadioButton>
            <ElRadioButton :value="2">二级推广人</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="状态" prop="status">
          <ElSelect
            v-model="queryParams.status"
            class="!w-240px"
            clearable
            placeholder="请选择状态"
          >
            <ElOption
              v-for="dict in getIntDictOptions(DICT_TYPE.BROKERAGE_RECORD_STATUS)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="绑定时间" prop="createTime">
          <ElDatePicker
            v-model="queryParams.createTime"
            :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
            class="!w-240px"
            end-placeholder="结束日期"
            start-placeholder="开始日期"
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

    <!-- 列表 -->
    <ContentWrap>
      <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
        <ElTableColumn align="center" label="订单编号" min-width="80px" prop="bizId" />
        <ElTableColumn align="center" label="用户编号" min-width="80px" prop="sourceUserId" />
        <ElTableColumn align="center" label="头像" prop="sourceUserAvatar" width="70px">
          <template #default="scope">
            <ElAvatar :src="scope.row.sourceUserAvatar" />
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="昵称" min-width="80px" prop="sourceUserNickname" />
        <ElTableColumn
          :formatter="fenToYuanFormatter"
          align="center"
          label="佣金"
          min-width="100px"
          prop="price"
        />
        <ElTableColumn align="center" label="状态" min-width="85" prop="status">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.BROKERAGE_RECORD_STATUS" :value="scope.row.status" />
          </template>
        </ElTableColumn>
        <ElTableColumn
          :formatter="dateTimeColumnFormatter"
          align="center"
          label="创建时间"
          prop="createTime"
          width="180px"
        />
      </ElTable>
      <!-- 分页 -->
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </ContentWrap>
  </Dialog>
</template>
