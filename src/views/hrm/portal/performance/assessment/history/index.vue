<!-- 我的绩效档案列表页 -->
<script lang="ts" setup>
import type { HrmPortalPerformanceAssessmentRespVO } from '@/api/hrm/portal/performance/assessment'
import type { FormInstance } from 'element-plus'
import { getPerformanceAssessmentPage } from '@/api/hrm/portal/performance/assessment'
import {
  checkHrmPortalAccess,
  formatHrmScore,
  formatHrmDateRange,
  formatHrmDateTime
} from '@/views/hrm/utils'

import PerformanceAssessmentDetail from '../detail/index.vue'

defineOptions({ name: 'HrmPortalPerformanceHistory' })

const router = useRouter() // 路由
const accessible = ref(false) // 是否可访问
const loading = ref(false) // 加载中
const total = ref(0) // 列表总数
const list = ref<HrmPortalPerformanceAssessmentRespVO[]>([]) // 列表数据
const queryFormRef = ref<FormInstance>() // 搜索表单 Ref
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  search: undefined,
  archived: true
})
const detailRef = ref<InstanceType<typeof PerformanceAssessmentDetail>>() // 详情组件 Ref

/** 查询我的绩效档案 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPerformanceAssessmentPage(queryParams)
    list.value = data.list || []
    total.value = data.total || 0
  } finally {
    loading.value = false
  }
}

/** 搜索 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 查看绩效档案详情 */
function handleDetail(row: HrmPortalPerformanceAssessmentRespVO) {
  detailRef.value?.open(row)
}

/** 页面激活时刷新绩效历史 */
onActivated(async () => {
  accessible.value = await checkHrmPortalAccess(router)
  if (!accessible.value) {
    return
  }
  await handleRefresh()
})
</script>

<template>
  <doc-alert
    title="【绩效】绩效考核、绩效档案"
    url="https://doc.iocoder.cn/hrm/performance/assessment/"
  />

  <div v-if="accessible">
    <ContentWrap>
      <ElForm
        ref="queryFormRef"
        class="-mb-15px"
        :model="queryParams"
        :inline="true"
        label-width="68px"
      >
        <ElFormItem label="考核名称" prop="search">
          <ElInput
            v-model="queryParams.search"
            class="!w-240px"
            clearable
            placeholder="请输入考核名称"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton @click="handleQuery"> <Icon icon="ep:search" class="mr-5px" /> 搜索 </ElButton>
          <ElButton @click="handleReset"> <Icon icon="ep:refresh" class="mr-5px" /> 重置 </ElButton>
        </ElFormItem>
      </ElForm>
    </ContentWrap>

    <ContentWrap>
      <ElTable v-loading="loading" :data="list" border>
        <ElTableColumn label="考核名称" prop="name" min-width="220" show-overflow-tooltip />
        <ElTableColumn label="考核周期" min-width="210">
          <template #default="scope">
            {{ formatHrmDateRange(scope.row.startTime, scope.row.endTime) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="绩效得分" width="110" align="center">
          <template #default="scope">{{ formatHrmScore(scope.row.score) }}</template>
        </ElTableColumn>
        <ElTableColumn label="绩效等级" width="110" align="center">
          <template #default="scope">
            <ElTag v-if="scope.row.resultLevel" type="success" effect="plain">
              {{ scope.row.resultLevel }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="绩效系数" width="100" align="center">
          <template #default="scope">{{ scope.row.coefficient }}</template>
        </ElTableColumn>
        <ElTableColumn label="归档时间" width="180">
          <template #default="scope">{{ formatHrmDateTime(scope.row.archiveTime) }}</template>
        </ElTableColumn>
        <ElTableColumn label="操作" fixed="right" width="90" align="center">
          <template #default="scope">
            <ElButton link type="primary" @click="handleDetail(scope.row)">查看</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
      <Pagination
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="handleRefresh"
      />
    </ContentWrap>

    <PerformanceAssessmentDetail ref="detailRef" />
  </div>
</template>
