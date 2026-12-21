<!-- 待办事项：分配给我的线索 -->
<script lang="ts" setup>
import type { CrmClueRespVO } from '@/api/crm/clue'

import { getCluePage } from '@/api/crm/clue'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

import { FOLLOWUP_STATUS } from './common'

defineOptions({ name: 'CrmClueFollowList' })

const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmClueRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  sceneType: 1,
  followUpStatus: false,
  transformStatus: false
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCluePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 打开线索详情 */
function handleDetail(id: number) {
  push({ name: 'CrmClueDetail', params: { id } })
}

/** 激活时刷新列表 */
onActivated(handleRefresh)

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <div class="pb-5 text-xl">分配给我的线索</div>
    <!-- 搜索 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="状态" prop="followUpStatus">
        <ElSelect
          v-model="queryParams.followUpStatus"
          class="!w-240px"
          placeholder="状态"
          @change="handleQuery"
        >
          <ElOption
            v-for="(option, index) in FOLLOWUP_STATUS"
            :label="option.label"
            :value="option.value"
            :key="index"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
  </ContentWrap>
  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="线索名称" align="center" prop="name" fixed="left" width="160">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.name }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="线索来源" align="center" prop="source" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_CUSTOMER_SOURCE" :value="scope.row.source" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="手机" align="center" prop="mobile" width="120" />
      <ElTableColumn label="电话" align="center" prop="telephone" width="130" />
      <ElTableColumn label="邮箱" align="center" prop="email" width="180" />
      <ElTableColumn label="地址" align="center" prop="detailAddress" width="180" />
      <ElTableColumn align="center" label="客户行业" prop="industryId" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_CUSTOMER_INDUSTRY" :value="scope.row.industryId" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="客户级别" prop="level" width="135">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_CUSTOMER_LEVEL" :value="scope.row.level" />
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
      <ElTableColumn
        label="最后跟进时间"
        align="center"
        prop="contactLastTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn align="center" label="最后跟进记录" prop="contactLastContent" width="200" />
      <ElTableColumn align="center" label="负责人" prop="ownerUserName" width="100px" />
      <ElTableColumn align="center" label="所属部门" prop="ownerUserDeptName" width="100" />
      <ElTableColumn
        label="更新时间"
        align="center"
        prop="updateTime"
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
      <ElTableColumn align="center" label="创建人" prop="creatorName" width="100px" />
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
