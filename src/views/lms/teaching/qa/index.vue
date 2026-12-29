<!-- 学员答疑列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsCourseQaRespVO, LmsTeachingQaPageReqVO } from '@/api/lms/teaching/qa'

import { getTeachingQaPage, updateQaHidden, updateQaTop } from '@/api/lms/teaching/qa'
import { LmsCourseQaHiddenOptions, LmsCourseQaReplyOptions } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { CourseSelect } from '@/views/lms/course/components'

import QaReplyForm from './modules/reply-form.vue'

defineOptions({ name: 'LmsTeachingQa' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<LmsCourseQaRespVO[]>([])
const queryParams = reactive<LmsTeachingQaPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  queryAll: false,
  courseId: undefined,
  content: undefined,
  replied: undefined,
  hidden: undefined
})
const queryFormRef = ref<FormInstance>()
const replyFormRef = ref<InstanceType<typeof QaReplyForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTeachingQaPage(queryParams)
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

/** 切换查看全部与只看本人 */
async function handleToggleQueryAll() {
  queryParams.queryAll = !queryParams.queryAll
  await handleQuery()
}

/** 查看提问 */
function handleView(row: LmsCourseQaRespVO) {
  replyFormRef.value?.open(row, false)
}

/** 回复提问 */
function handleReply(row: LmsCourseQaRespVO) {
  replyFormRef.value?.open(row, true)
}

/** 置顶或取消置顶提问 */
async function handleTop(row: LmsCourseQaRespVO) {
  await updateQaTop({ id: row.id, top: !row.top })
  message.success('操作成功')
  await handleRefresh()
}

/** 隐藏或恢复提问 */
async function handleHide(row: LmsCourseQaRespVO) {
  try {
    await message.confirm(
      row.hidden ? '确认恢复显示该提问？' : '确认隐藏该提问？隐藏后学员端不再展示。'
    )
  } catch {
    return
  }
  await updateQaHidden({ id: row.id, hidden: !row.hidden })
  message.success('操作成功')
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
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
      <ElFormItem v-if="checkPermi(['lms:course:query'])" label="课程" prop="courseId">
        <CourseSelect v-model="queryParams.courseId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="提问内容" prop="content">
        <ElInput
          v-model="queryParams.content"
          class="!w-240px"
          clearable
          placeholder="请输入提问内容"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="答复状态" prop="replied">
        <ElSelect
          v-model="queryParams.replied"
          class="!w-240px"
          clearable
          placeholder="请选择答复状态"
        >
          <ElOption
            v-for="item in LmsCourseQaReplyOptions"
            :key="item.label"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="是否隐藏" prop="hidden">
        <ElSelect
          v-model="queryParams.hidden"
          class="!w-240px"
          clearable
          placeholder="请选择是否隐藏"
        >
          <ElOption
            v-for="item in LmsCourseQaHiddenOptions"
            :key="item.label"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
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
        <ElButton
          v-hasPermi="['lms:teaching-qa:query-all']"
          :type="queryParams.queryAll ? 'primary' : 'default'"
          data-testid="lms-tqa-query-all"
          @click="handleToggleQueryAll"
        >
          <Icon class="mr-5px" icon="ep:view" />
          {{ queryParams.queryAll ? '只看本人' : '查看全部' }}
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap data-testid="lms-tqa-table">
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="提问内容" min-width="260">
        <template #default="{ row }">
          <ElTag v-if="row.top" class="mr-4px" size="small" type="danger">置顶</ElTag>
          <ElTag v-if="row.hidden" class="mr-4px" size="small" type="info">已隐藏</ElTag>
          <ElLink
            v-if="checkPermi(['lms:teaching-qa:query'])"
            type="primary"
            underline="never"
            @click="handleView(row)"
          >
            <span class="break-all">{{ row.content }}</span>
          </ElLink>
          <span v-else class="break-all">{{ row.content }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="提问人" prop="nickname" width="100" />
      <ElTableColumn label="课程 / 课时" min-width="160">
        <template #default="{ row }">
          <div>{{ row.courseName }}</div>
          <div class="text-12px text-[var(--el-text-color-secondary)]">{{ row.lessonName }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="答复状态" width="100">
        <template #default="{ row }">
          <ElTag :type="row.replied ? 'success' : 'warning'">
            {{ LmsCourseQaReplyOptions.find((item) => item.value === !!row.replied)?.label }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="回复数" prop="replyCount" width="80" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="最近提问"
        prop="lastAskTime"
        width="170"
      />
      <ElTableColumn align="center" fixed="right" label="操作" width="180">
        <template #default="{ row }">
          <ElButton
            v-if="!row.hidden"
            v-hasPermi="['lms:teaching-qa:reply']"
            link
            type="primary"
            @click="handleReply(row)"
          >
            回复
          </ElButton>
          <ElButton
            v-hasPermi="['lms:teaching-qa:manage']"
            link
            type="primary"
            @click="handleTop(row)"
          >
            {{ row.top ? '取消置顶' : '置顶' }}
          </ElButton>
          <ElButton
            v-hasPermi="['lms:teaching-qa:hide']"
            :type="row.hidden ? 'success' : 'danger'"
            link
            @click="handleHide(row)"
          >
            {{ row.hidden ? '恢复' : '隐藏' }}
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：回复提问 -->
  <QaReplyForm ref="replyFormRef" @success="handleRefresh" />
</template>
