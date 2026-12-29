<!-- 我的课程页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsPortalMyCoursePageReqVO, LmsPortalMyCourseRespVO } from '@/api/lms/portal/course'

import { getMyCoursePage } from '@/api/lms/portal/course'
import { createFavorite, deleteFavorite } from '@/api/lms/portal/favorite'
import { DICT_TYPE, LmsEnrollmentStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'LmsPortalCourse' })

const message = useMessage()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<LmsPortalMyCourseRespVO[]>([])
const queryParams = reactive<LmsPortalMyCoursePageReqVO>({
  pageNo: 1,
  pageSize: 20,
  name: undefined,
  status: undefined,
  onlyFavorite: false
})
const queryFormRef = ref<FormInstance>()
let activated = false // 是否已首次激活；首次进入由 onMounted 加载，避免重复请求

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMyCoursePage(queryParams)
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
async function handleFavorite(row: LmsPortalMyCourseRespVO) {
  if (row.favorite) {
    await deleteFavorite(row.courseId)
    message.success('已取消收藏')
  } else {
    await createFavorite(row.courseId)
    message.success('收藏成功')
  }
  await handleRefresh()
}

/** 学习按钮文案 */
function getLearnText(row: LmsPortalMyCourseRespVO) {
  if (row.status === LmsEnrollmentStatusEnum.FINISHED) {
    return '复习'
  }
  return row.status === LmsEnrollmentStatusEnum.NOT_STARTED ? '开始学习' : '继续学习'
}

/** 初始化 */
onMounted(handleQuery)

/** 从缓存页面返回时刷新列表 */
onActivated(() => {
  if (!activated) {
    activated = true
    return
  }
  handleRefresh()
})
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="课程名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入课程名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="学习状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择学习状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.LMS_ENROLLMENT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="课程收藏" prop="onlyFavorite">
        <ElCheckbox
          v-model="queryParams.onlyFavorite"
          data-testid="lms-my-course-fav-toggle"
          @change="handleQuery"
        >
          只看收藏
        </ElCheckbox>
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
    <div v-loading="loading" class="min-h-300px" data-testid="lms-my-course-list">
      <ElEmpty v-if="!loading && !list.length" description="暂无课程，可到选课报名页选课" />
      <ElRow :gutter="16">
        <ElCol v-for="item in list" :key="item.enrollmentId" :lg="6" :md="8" :xs="24">
          <ElCard :body-style="{ padding: '0' }" class="mb-16px" shadow="hover">
            <ElImage :src="item.coverUrl" class="block h-140px w-full" fit="cover">
              <template #error>
                <div
                  class="h-full flex items-center justify-center bg-[var(--el-fill-color-light)]"
                >
                  <Icon :size="36" color="var(--el-text-color-placeholder)" icon="ep:reading" />
                </div>
              </template>
            </ElImage>
            <div class="p-12px">
              <div class="flex items-center justify-between gap-8px">
                <span :title="item.courseName" class="truncate font-bold">
                  {{ item.courseName }}
                </span>
                <ElButton
                  :title="item.favorite ? '取消收藏' : '收藏'"
                  :type="item.favorite ? 'warning' : 'info'"
                  link
                  @click="handleFavorite(item)"
                >
                  <Icon :icon="item.favorite ? 'ep:star-filled' : 'ep:star'" :size="18" />
                </ElButton>
              </div>
              <div class="my-6px truncate text-12px text-[var(--el-text-color-secondary)]">
                {{ item.planId ? item.planName || '培训计划' : '自主选课' }}
              </div>
              <ElProgress :percentage="item.progress" />
              <div
                class="mt-6px flex justify-between text-12px text-[var(--el-text-color-secondary)]"
              >
                <span>{{ item.finishedLessonCount }} / {{ item.lessonCount ?? 0 }} 课时</span>
                <span v-if="item.finishTime">完成于 {{ formatDateTime(item.finishTime) }}</span>
                <span v-else-if="item.deadline">截止 {{ formatDateTime(item.deadline) }}</span>
              </div>
              <div class="mt-8px flex items-center justify-between">
                <DictTag :type="DICT_TYPE.LMS_ENROLLMENT_STATUS" :value="item.status" />
                <ElButton
                  v-if="item.status !== LmsEnrollmentStatusEnum.WITHDRAWN"
                  size="small"
                  type="primary"
                  @click="push({ name: 'LmsPortalLearn', query: { id: item.enrollmentId } })"
                >
                  {{ getLearnText(item) }}
                </ElButton>
              </div>
            </div>
          </ElCard>
        </ElCol>
      </ElRow>
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </div>
  </ContentWrap>
</template>
