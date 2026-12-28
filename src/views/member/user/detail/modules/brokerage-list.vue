<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BrokerageUserPageReqVO, BrokerageUserRespVO } from '@/api/mall/trade/brokerage/user'

import { getBrokerageUserPage } from '@/api/mall/trade/brokerage/user'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'UserBrokerageList' })

const { bindUserId } = defineProps<{ bindUserId: number }>()

const loading = ref(true)
const total = ref(0)
const list = ref<BrokerageUserRespVO[]>([])
const queryParams = reactive<BrokerageUserPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  bindUserId: undefined,
  level: undefined,
  bindUserTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.bindUserId = bindUserId
    const data = await getBrokerageUserPage(queryParams)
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

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="85px"
    >
      <ElFormItem label="用户类型" prop="level">
        <ElRadioGroup v-model="queryParams.level" @change="handleQuery">
          <ElRadioButton>全部</ElRadioButton>
          <ElRadioButton :value="1">一级推广人</ElRadioButton>
          <ElRadioButton :value="2">二级推广人</ElRadioButton>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="绑定时间" prop="bindUserTime">
        <ElDatePicker
          v-model="queryParams.bindUserTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon icon="ep:refresh" class="mr-5px" />
          重置
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="用户编号" align="center" prop="id" min-width="80px" />
      <ElTableColumn label="头像" align="center" prop="avatar" width="70px">
        <template #default="scope">
          <ElAvatar :src="scope.row.avatar" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="昵称" align="center" prop="nickname" min-width="80px" />
      <ElTableColumn label="等级" align="center" prop="level" min-width="80px">
        <template #default="scope">
          <ElTag v-if="scope.row.bindUserId === bindUserId">一级</ElTag>
          <ElTag v-else>二级</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="绑定时间"
        align="center"
        prop="bindUserTime"
        :formatter="dateTimeColumnFormatter"
        width="170px"
      />
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
