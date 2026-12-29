<!-- 选课报名：讲师名录 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsLecturerRespVO } from '@/api/lms/lecturer'
import type { LmsPortalLecturerPageReqVO } from '@/api/lms/portal/catalog'

import { getCatalogLecturerPage } from '@/api/lms/portal/catalog'

defineOptions({ name: 'LmsPortalCatalogLecturerTab' })
const emit = defineEmits<{ detail: [id: number] }>()

const loading = ref(false)
const total = ref(0)
const list = ref<LmsLecturerRespVO[]>([])
const queryParams = reactive<LmsPortalLecturerPageReqVO>({
  pageNo: 1,
  pageSize: 20,
  name: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCatalogLecturerPage(queryParams)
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
  <div v-loading="loading" class="min-h-300px" data-testid="lms-catalog-lecturers">
    <!-- 搜索 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      label-width="68px"
      @submit.prevent
    >
      <ElFormItem label="讲师姓名" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入讲师姓名"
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
    <ElEmpty v-if="!loading && !list.length" description="暂无讲师" />
    <ElRow :gutter="16">
      <ElCol v-for="item in list" :key="item.id" :lg="6" :md="8" :xs="24">
        <ElCard class="mb-16px cursor-pointer" shadow="hover" @click="emit('detail', item.id)">
          <div class="flex items-center gap-12px">
            <ElAvatar :size="48" :src="item.avatar" class="shrink-0">
              {{ item.name.slice(0, 1) }}
            </ElAvatar>
            <div class="min-w-0">
              <div :title="item.name" class="truncate font-bold">{{ item.name }}</div>
              <div class="truncate text-12px text-[var(--el-text-color-secondary)]">
                {{ item.position }}
              </div>
            </div>
          </div>
          <p
            class="my-12px h-54px text-12px leading-18px line-clamp-3 text-[var(--el-text-color-secondary)]"
          >
            {{ item.introduction || '暂无简介' }}
          </p>
          <div class="flex items-center justify-between">
            <ElTag size="small" type="primary">{{ item.courseCount ?? 0 }} 门课程</ElTag>
            <span class="text-12px text-[var(--el-text-color-placeholder)]">查看主页 &gt;</span>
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
