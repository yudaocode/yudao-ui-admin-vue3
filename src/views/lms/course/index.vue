<!-- 课程列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsCoursePageReqVO, LmsCourseRespVO } from '@/api/lms/course'

import {
  copyCourse,
  deleteCourse,
  exportCoursePackage,
  getCoursePage,
  updateCourseStatus
} from '@/api/lms/course'
import { DICT_TYPE, LmsCourseStatusEnum } from '@/utils/constants'
import { dateTimeColumnFormatter, formatSeconds } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { CategoryTreeSelect } from '@/views/lms/category/components'
import { LecturerSelect } from '@/views/lms/lecturer/components'
import { AssignCourseForm } from '@/views/lms/study/components'

import CourseForm from './modules/form.vue'
import ImportForm from './modules/import-form.vue'

defineOptions({ name: 'LmsCourse' })

const message = useMessage()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<LmsCourseRespVO[]>([])
const queryParams = reactive<LmsCoursePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  categoryId: undefined,
  status: undefined,
  lecturerId: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof CourseForm>>()
const assignFormRef = ref<InstanceType<typeof AssignCourseForm>>()
const importFormRef = ref<InstanceType<typeof ImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCoursePage(queryParams)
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

/** 重置搜索条件，保留左侧选中的分类 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 选中分类 */
async function handleCategorySelect(categoryId?: number) {
  queryParams.categoryId = categoryId
  await handleQuery()
}

/** 新增或编辑课程 */
function handleForm(id?: number) {
  return formRef.value?.open(id, queryParams.categoryId)
}

/** 预览课程 */
function handlePreview(id: number) {
  push({ name: 'LmsCoursePreview', query: { id } })
}

/** 删除课程 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteCourse(id)
  message.success('删除成功')
  await handleRefresh()
}

/** 发布或下架课程 */
async function handleUpdateStatus(row: LmsCourseRespVO) {
  const publish = row.status !== LmsCourseStatusEnum.PUBLISHED
  try {
    await message.confirm(
      publish
        ? `确认发布课程“${row.name}”？`
        : `确认下架课程“${row.name}”？下架后不能再新选课，已选课的学员可以继续学习。`
    )
  } catch {
    return
  }
  await updateCourseStatus({
    id: row.id,
    status: publish ? LmsCourseStatusEnum.PUBLISHED : LmsCourseStatusEnum.OFFLINE
  })
  message.success(publish ? '发布成功' : '下架成功')
  await handleRefresh()
}

/** 分发「更多」下拉里的行操作 */
function handleCommand(command: string, row: LmsCourseRespVO) {
  // TODO @AI：一般 command 会 handle 开头么？agents md 定下规范噢；
  switch (command) {
    case 'handleCopy':
      return handleCopy(row)
    case 'handleExportPackage':
      return handleExportPackage(row)
    case 'handleDelete':
      return handleDelete(row.id)
    case 'handleArchive':
      return handleArchive(row.id)
    case 'handleFunnel':
      return handleFunnel(row.id)
    case 'handleAssign':
      return assignFormRef.value?.open(row.id)
    default:
      break
  }
}

/** 复制课程 */
async function handleCopy(row: LmsCourseRespVO) {
  try {
    await message.confirm(`确认复制课程“${row.name}”？将生成包含完整大纲的草稿课程。`)
  } catch {
    return
  }
  await copyCourse(row.id)
  message.success('复制成功')
  await handleRefresh()
}

/** 导入课程包 */
function handleImport() {
  importFormRef.value?.open()
}

/** 导出课程包 ZIP */
async function handleExportPackage(row: LmsCourseRespVO) {
  const data = await exportCoursePackage(row.id)
  download.zip(data, `${row.name}.zip`)
}

/** 查看课程的学习数据：跳转学习档案并按课程筛选 */
function handleArchive(courseId: number) {
  return push({ name: 'LmsStudyArchive', query: { courseId } })
}

/** 查看课程的完课漏斗：跳转学习档案的完课漏斗标签页并按课程筛选 */
function handleFunnel(courseId: number) {
  return push({ name: 'LmsStudyArchive', query: { tab: 'funnel', courseId } })
}

/** 是否处于即将上线预告中：已发布、勾选预告，且未设置上架时间或未到上架时间 */
function isUpcoming(row: LmsCourseRespVO) {
  return (
    row.status === LmsCourseStatusEnum.PUBLISHED &&
    !!row.upcoming &&
    (!row.publishTime || Number(row.publishTime) > Date.now())
  )
}

/** 是否处于定时上架中：已发布、未勾选预告，且未到上架时间 */
function isScheduled(row: LmsCourseRespVO) {
  return (
    row.status === LmsCourseStatusEnum.PUBLISHED &&
    !row.upcoming &&
    !!row.publishTime &&
    Number(row.publishTime) > Date.now()
  )
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <ElRow :gutter="20">
    <!-- 左侧分类树 -->
    <ElCol :span="4" :xs="24">
      <ContentWrap class="h-1/1" data-testid="lms-category-tree">
        <CategoryTreeSelect @node-click="handleCategorySelect" />
      </ContentWrap>
    </ElCol>
    <ElCol :span="20" :xs="24">
      <!-- 搜索 -->
      <ContentWrap data-testid="lms-course-search">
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
          <ElFormItem label="讲师" prop="lecturerId">
            <LecturerSelect
              v-model="queryParams.lecturerId"
              :disable-inactive="false"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="课程状态" prop="status">
            <ElSelect
              v-model="queryParams.status"
              class="!w-240px"
              clearable
              placeholder="请选择课程状态"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.LMS_COURSE_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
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
            <ElButton v-hasPermi="['lms:course:create']" plain type="primary" @click="handleForm()">
              <Icon class="mr-5px" icon="ep:plus" />
              新增
            </ElButton>
            <ElButton
              v-hasPermi="['lms:course:create']"
              data-testid="lms-course-import-btn"
              plain
              @click="handleImport"
            >
              <Icon class="mr-5px" icon="ep:upload" />
              导入课程包
            </ElButton>
          </ElFormItem>
        </ElForm>
      </ContentWrap>

      <!-- 列表 -->
      <ContentWrap data-testid="lms-course-table">
        <ElTable v-loading="loading" :data="list">
          <ElTableColumn label="课程" min-width="240">
            <template #default="{ row }">
              <div class="flex items-center gap-10px">
                <ElImage
                  v-if="row.coverUrl"
                  :src="row.coverUrl"
                  class="h-45px w-80px shrink-0 rounded-4px"
                  fit="cover"
                />
                <ElLink
                  v-if="checkPermi(['lms:course:query'])"
                  type="primary"
                  underline="never"
                  @click="handlePreview(row.id)"
                >
                  <span class="line-clamp-2">{{ row.name }}</span>
                </ElLink>
                <span v-else class="line-clamp-2">{{ row.name }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="分类" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">{{ row.categoryNames?.join('、') }}</template>
          </ElTableColumn>
          <ElTableColumn align="center" label="讲师" min-width="120">
            <template #default="{ row }">{{ row.lecturerNames?.join('、') }}</template>
          </ElTableColumn>
          <ElTableColumn align="center" label="课时" prop="lessonCount" width="70" />
          <ElTableColumn align="center" label="总时长" width="90">
            <template #default="{ row }">
              {{ row.totalDuration ? formatSeconds(row.totalDuration) : '' }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="学分" prop="credit" width="70" />
          <ElTableColumn align="center" label="学习人次" width="90">
            <template #default="{ row }">
              <ElLink
                v-if="checkPermi(['lms:study-archive:query'])"
                type="primary"
                underline="never"
                @click="handleArchive(row.id)"
              >
                {{ row.studentCount }}
              </ElLink>
              <span v-else>{{ row.studentCount }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="自主选课" width="90">
            <template #default="{ row }">{{ row.disableSelfLearning ? '禁止' : '允许' }}</template>
          </ElTableColumn>
          <ElTableColumn align="center" label="可见部门" show-overflow-tooltip width="130">
            <template #default="{ row }">
              {{ row.deptNames?.length ? row.deptNames.join('、') : '全员' }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="状态" width="125">
            <template #default="{ row }">
              <DictTag :type="DICT_TYPE.LMS_COURSE_STATUS" :value="row.status" />
              <ElTag v-if="isUpcoming(row)" class="ml-4px" size="small" type="warning">预告</ElTag>
              <ElTag v-else-if="isScheduled(row)" class="ml-4px" size="small" type="info">
                定时
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :formatter="dateTimeColumnFormatter"
            align="center"
            label="上架时间"
            prop="publishTime"
            width="170"
          />
          <ElTableColumn align="center" fixed="right" label="操作" width="210">
            <template #default="{ row }">
              <div class="flex items-center justify-center">
                <ElButton
                  v-hasPermi="['lms:course:update']"
                  link
                  type="primary"
                  @click="push({ name: 'LmsCourseForm', query: { id: row.id } })"
                >
                  编排
                </ElButton>
                <ElButton
                  v-hasPermi="['lms:course:update']"
                  link
                  type="primary"
                  @click="handleForm(row.id)"
                >
                  编辑
                </ElButton>
                <ElButton
                  v-hasPermi="['lms:course:publish']"
                  :type="row.status === LmsCourseStatusEnum.PUBLISHED ? 'warning' : 'success'"
                  link
                  @click="handleUpdateStatus(row)"
                >
                  {{ row.status === LmsCourseStatusEnum.PUBLISHED ? '下架' : '发布' }}
                </ElButton>
                <ElDropdown
                  v-if="
                    checkPermi(['lms:course:create']) ||
                    checkPermi(['lms:course:query']) ||
                    checkPermi(['lms:study-archive:query']) ||
                    (row.status === LmsCourseStatusEnum.PUBLISHED &&
                      checkPermi(['lms:study-archive:update'])) ||
                    (row.status !== LmsCourseStatusEnum.PUBLISHED &&
                      checkPermi(['lms:course:delete']))
                  "
                  class="ml-12px"
                  @command="(command) => handleCommand(command, row)"
                >
                  <ElButton link type="primary"><Icon icon="ep:d-arrow-right" />更多</ElButton>
                  <template #dropdown>
                    <ElDropdownMenu>
                      <ElDropdownItem v-if="checkPermi(['lms:course:create'])" command="handleCopy">
                        <Icon icon="ep:copy-document" />复制
                      </ElDropdownItem>
                      <ElDropdownItem
                        v-if="checkPermi(['lms:course:query'])"
                        command="handleExportPackage"
                      >
                        <Icon icon="ep:download" />导出课程包
                      </ElDropdownItem>
                      <ElDropdownItem
                        v-if="checkPermi(['lms:study-archive:query'])"
                        command="handleArchive"
                      >
                        <Icon icon="ep:data-analysis" />学习数据
                      </ElDropdownItem>
                      <ElDropdownItem
                        v-if="checkPermi(['lms:study-archive:query'])"
                        command="handleFunnel"
                      >
                        <Icon icon="ep:filter" />完课漏斗
                      </ElDropdownItem>
                      <ElDropdownItem
                        v-if="
                          row.status === LmsCourseStatusEnum.PUBLISHED &&
                          checkPermi(['lms:study-archive:update'])
                        "
                        command="handleAssign"
                      >
                        <Icon icon="ep:user" />指派学员
                      </ElDropdownItem>
                      <ElDropdownItem
                        v-if="
                          row.status !== LmsCourseStatusEnum.PUBLISHED &&
                          checkPermi(['lms:course:delete'])
                        "
                        command="handleDelete"
                      >
                        <Icon icon="ep:delete" />删除
                      </ElDropdownItem>
                    </ElDropdownMenu>
                  </template>
                </ElDropdown>
              </div>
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
    </ElCol>
  </ElRow>

  <!-- 表单弹窗 -->
  <CourseForm ref="formRef" @success="handleRefresh" />
  <!-- 表单弹窗：指派学员 -->
  <AssignCourseForm ref="assignFormRef" @success="handleRefresh" />
  <!-- 表单弹窗：导入课程包 -->
  <ImportForm ref="importFormRef" @success="handleRefresh" />
</template>
