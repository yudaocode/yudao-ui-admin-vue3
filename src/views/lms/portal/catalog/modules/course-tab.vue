<!-- 选课报名：在线课程列表 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsPortalCoursePageReqVO, LmsPortalCourseRespVO } from '@/api/lms/portal/catalog'

import { getCatalogCoursePage } from '@/api/lms/portal/catalog'
import { createFavorite, deleteFavorite } from '@/api/lms/portal/favorite'
import { CommonStatusEnum } from '@/utils/constants'
import { CategorySelect } from '@/views/lms/category/components'

defineOptions({ name: 'LmsPortalCatalogCourseTab' })
const emit = defineEmits<{ detail: [id: number] }>()

const message = useMessage()

const loading = ref(false)
const total = ref(0)
const list = ref<LmsPortalCourseRespVO[]>([])
const queryParams = reactive<LmsPortalCoursePageReqVO>({
  pageNo: 1,
  pageSize: 20,
  name: undefined,
  categoryId: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCatalogCoursePage(queryParams)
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

/** 收藏或取消收藏 */
async function handleFavorite(row: LmsPortalCourseRespVO) {
  if (row.favorite) {
    await deleteFavorite(row.id)
  } else {
    await createFavorite(row.id)
  }
  row.favorite = !row.favorite
  message.success(row.favorite ? '收藏成功' : '已取消收藏')
}

/** 初始化 */
onMounted(handleQuery)

/** 供父组件刷新列表 */
defineExpose({ handleRefresh })
</script>

<template>
  <div v-loading="loading" class="min-h-300px" data-testid="lms-catalog-courses">
    <!-- 搜索 -->
    <!-- TODO DONE @AI：应该回到 label 里；保持搜索的风格一致性；其它 portal 也是类似噢；已改为带 label 的标准搜索表单，培训报名、我的课程、我的计划、我的学分与课程答疑同步调整 -->
    <ElForm ref="queryFormRef" :inline="true" :model="queryParams" label-width="68px">
      <ElFormItem label="课程名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入课程名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="课程分类" prop="categoryId">
        <CategorySelect
          v-model="queryParams.categoryId"
          :status="CommonStatusEnum.ENABLE"
          class="!w-240px"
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
    <ElEmpty v-if="!loading && !list.length" description="暂无开放选课的课程" />
    <ElRow :gutter="16">
      <ElCol v-for="item in list" :key="item.id" :lg="6" :md="8" :xs="24">
        <ElCard
          :body-style="{ padding: '0' }"
          class="mb-16px cursor-pointer"
          shadow="hover"
          @click="emit('detail', item.id)"
        >
          <ElImage :src="item.coverUrl" class="block h-140px w-full" fit="cover">
            <template #error>
              <div class="h-full flex items-center justify-center bg-[var(--el-fill-color-light)]">
                <Icon :size="36" color="var(--el-text-color-placeholder)" icon="ep:reading" />
              </div>
            </template>
          </ElImage>
          <div class="p-12px">
            <div class="flex items-center justify-between gap-8px">
              <span :title="item.name" class="truncate font-bold">{{ item.name }}</span>
              <ElButton
                :title="item.favorite ? '取消收藏' : '收藏'"
                :type="item.favorite ? 'warning' : 'info'"
                link
                @click.stop="handleFavorite(item)"
              >
                <Icon :icon="item.favorite ? 'ep:star-filled' : 'ep:star'" :size="18" />
              </ElButton>
            </div>
            <p
              class="my-6px h-36px text-12px leading-18px line-clamp-2 text-[var(--el-text-color-secondary)]"
            >
              {{ item.introduction }}
            </p>
            <div
              class="flex items-center justify-between text-12px text-[var(--el-text-color-secondary)]"
            >
              <span class="truncate">{{ item.lecturerNames?.join('、') }}</span>
              <span class="shrink-0">{{ item.lessonCount }} 课时 · {{ item.credit }} 学分</span>
            </div>
            <ElTag v-if="item.enrollmentId" class="mt-8px" size="small" type="success">
              已选课
            </ElTag>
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
