<!-- 选课报名：培训报名列表 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  LmsPortalPlanCatalogPageReqVO,
  LmsPortalPlanCatalogRespVO
} from '@/api/lms/portal/catalog'

import { getCatalogPlanPage } from '@/api/lms/portal/catalog'
import { LMS_DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

defineOptions({ name: 'LmsPortalCatalogPlanTab' })
const emit = defineEmits<{ detail: [id: number] }>()

const loading = ref(false)
const total = ref(0)
const list = ref<LmsPortalPlanCatalogRespVO[]>([])
const queryParams = reactive<LmsPortalPlanCatalogPageReqVO>({
  pageNo: 1,
  pageSize: 20,
  name: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCatalogPlanPage(queryParams)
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
onMounted(handleQuery)

/** 供父组件刷新列表 */
defineExpose({ handleRefresh })
</script>

<template>
  <div v-loading="loading" class="min-h-300px" data-testid="lms-catalog-plans">
    <!-- 搜索 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      label-width="68px"
      @submit.prevent
    >
      <ElFormItem label="计划名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入计划名称"
          @keyup.enter="handleQuery"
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
    <!-- 列表 -->
    <ElEmpty v-if="!loading && !list.length" description="暂无开放报名的培训计划" />
    <ElRow :gutter="16">
      <ElCol v-for="item in list" :key="item.id" :md="12" :xs="24">
        <ElCard class="mb-16px cursor-pointer" shadow="hover" @click="emit('detail', item.id)">
          <div class="mb-8px flex items-center gap-8px">
            <span class="truncate font-bold">{{ item.name }}</span>
            <DictTag :type="LMS_DICT_TYPE.PLAN_TRAIN_MODE" :value="item.trainMode" />
            <DictTag
              v-if="item.planUserStatus != null"
              :type="LMS_DICT_TYPE.PLAN_USER_STATUS"
              :value="item.planUserStatus"
            />
          </div>
          <p class="mb-8px h-20px truncate text-13px text-[var(--el-text-color-secondary)]">
            {{ item.description }}
          </p>
          <div class="text-13px leading-24px">
            <div>培训时间：{{ formatDate(item.startTime) }} 至 {{ formatDate(item.endTime) }}</div>
            <div>报名截止：{{ formatDateTime(item.enrollEndTime) }}</div>
            <div>已报名：{{ item.enrolledCount }} / {{ item.maxCount || '不限' }}</div>
          </div>
        </ElCard>
      </ElCol>
    </ElRow>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </div>
</template>
