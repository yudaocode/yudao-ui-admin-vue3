<!-- 学员端培训计划历史公告弹窗：只读展示完整公告流 -->
<script lang="ts" setup>
import type { LmsPlanNoticePageReqVO, LmsPlanNoticeRespVO } from '@/api/lms/plan/notice'

import { getPortalPlanNoticePage } from '@/api/lms/portal/plan'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'LmsPortalPlanNoticeDialog' })

const dialogVisible = ref(false)
const title = ref('历史公告')
const loading = ref(false)
const total = ref(0)
const list = ref<LmsPlanNoticeRespVO[]>([])
const queryParams = reactive<LmsPlanNoticePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  planId: 0
})

/** 打开弹窗 */
async function open(planId: number, planName: string) {
  title.value = `历史公告 - ${planName}`
  queryParams.planId = planId
  queryParams.pageNo = 1
  list.value = []
  total.value = 0
  dialogVisible.value = true
  await handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPortalPlanNoticePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 供父组件打开历史公告弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" max-height="65vh" scroll width="760">
    <div v-loading="loading" class="min-h-200px" data-testid="lms-portal-plan-notice-dialog">
      <ElEmpty v-if="!loading && !list.length" description="暂无公告" />
      <div
        v-for="item in list"
        :key="item.id"
        class="mb-12px border-b border-b-[var(--el-border-color-lighter)] border-b-solid pb-12px last:border-b-0"
      >
        <div class="flex items-center gap-6px">
          <ElTag v-if="item.top" size="small" type="warning">置顶</ElTag>
          <span class="font-bold">{{ item.title }}</span>
        </div>
        <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
          <span>{{ item.publisherUserNickname }}</span>
          <span class="ml-12px">{{ formatDateTime(item.createTime) }}</span>
        </div>
        <div class="mt-8px whitespace-pre-wrap text-14px leading-22px">{{ item.content }}</div>
      </div>
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </div>
  </Dialog>
</template>
