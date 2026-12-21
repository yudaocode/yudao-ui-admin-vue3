<!-- 待办事项：今日需联系客户 -->
<script lang="ts" setup>
import type { CrmCustomerPageReqVO, CrmCustomerRespVO } from '@/api/crm/customer'

import { getCustomerPage } from '@/api/crm/customer'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

import { CONTACT_STATUS, SCENE_TYPES } from './common'

defineOptions({ name: 'CrmCustomerTodayContactList' })

const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmCustomerRespVO[]>([])
const queryParams = ref<CrmCustomerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  contactStatus: 1,
  sceneType: 1,
  pool: undefined // 是否公海数据
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCustomerPage(queryParams.value)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索 */
function handleQuery() {
  queryParams.value.pageNo = 1
  handleRefresh()
}

/** 打开客户详情 */
function handleDetail(id: number) {
  push({ name: 'CrmCustomerDetail', params: { id } })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <div class="pb-5 text-xl"> 今日需联系客户 </div>
    <!-- 搜索 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="状态" prop="contactStatus">
        <ElSelect
          v-model="queryParams.contactStatus"
          class="!w-240px"
          placeholder="状态"
          @change="handleQuery"
        >
          <ElOption
            v-for="(option, index) in CONTACT_STATUS"
            :label="option.label"
            :value="option.value"
            :key="index"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="归属" prop="sceneType">
        <ElSelect
          v-model="queryParams.sceneType"
          class="!w-240px"
          placeholder="归属"
          @change="handleQuery"
        >
          <ElOption
            v-for="(option, index) in SCENE_TYPES"
            :label="option.label"
            :value="option.value"
            :key="index"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
  </ContentWrap>
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" label="客户名称" fixed="left" prop="name" width="160">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.name }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="客户来源" prop="source" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_CUSTOMER_SOURCE" :value="scope.row.source" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="手机" align="center" prop="mobile" width="120" />
      <ElTableColumn label="电话" align="center" prop="telephone" width="130" />
      <ElTableColumn label="邮箱" align="center" prop="email" width="180" />
      <ElTableColumn align="center" label="客户级别" prop="level" width="135">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_CUSTOMER_LEVEL" :value="scope.row.level" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="客户行业" prop="industryId" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_CUSTOMER_INDUSTRY" :value="scope.row.industryId" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="下次联系时间"
        prop="contactNextTime"
        width="180px"
      />
      <ElTableColumn align="center" label="备注" prop="remark" width="200" />
      <ElTableColumn align="center" label="锁定状态" prop="lockStatus">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.lockStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="成交状态" prop="dealStatus">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.dealStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="最后跟进时间"
        prop="contactLastTime"
        width="180px"
      />
      <ElTableColumn align="center" label="最后跟进记录" prop="contactLastContent" width="200" />
      <ElTableColumn label="地址" align="center" prop="detailAddress" width="180" />
      <ElTableColumn align="center" label="距离进入公海天数" prop="poolDay" width="140">
        <template #default="scope"> {{ scope.row.poolDay }} 天</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="负责人" prop="ownerUserName" width="100px" />
      <ElTableColumn align="center" label="所属部门" prop="ownerUserDeptName" width="100px" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="更新时间"
        prop="updateTime"
        width="180px"
      />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180px"
      />
      <ElTableColumn align="center" label="创建人" prop="creatorName" width="100px" />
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

<style lang="scss"></style>
