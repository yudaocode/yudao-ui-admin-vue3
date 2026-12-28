<!-- 考试管理页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ExamExaminationPageReqVO, ExamExaminationRespVO } from '@/api/exam/examination'

import {
  archiveExam,
  copyExam,
  deleteExam,
  getExamPage,
  publishExam,
  publishExamScore,
  withdrawExam
} from '@/api/exam/examination'
import {
  DICT_TYPE,
  ExamCategoryTypeEnum,
  ExamDisplayStatusEnum,
  ExamScoreVisibleTypeEnum
} from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { ExamCategorySelect } from '@/views/exam/category/components'

import ExamForm from './modules/form.vue'

defineOptions({ name: 'ExamExamination' })

const router = useRouter()
const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<ExamExaminationRespVO[]>([])
const queryParams = reactive<ExamExaminationPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  categoryId: undefined,
  displayStatus: undefined,
  startTime: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof ExamForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getExamPage({
      ...queryParams,
      // TODO @AI：为什么要 categoryId: queryParams.categoryId || undefined 呢？
      categoryId: queryParams.categoryId || undefined
    })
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

/** 新增或编辑考试 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 查看考试详情 */
function handleDetail(id: number) {
  return router.push({ name: 'ExamExaminationDetail', params: { examinationId: id } })
}

/** 发布考试 */
async function handlePublish(row: ExamExaminationRespVO) {
  try {
    await message.confirm(`发布后将按参考范围生成考生名单，确认发布「${row.name}」吗？`)
  } catch {
    return
  }
  // 发起发布
  const userCount = await publishExam(row.id)
  message.success(`发布成功，已生成 ${userCount} 名考生`)
  // 刷新列表
  await handleRefresh()
}

/** 撤回考试 */
async function handleWithdraw(row: ExamExaminationRespVO) {
  try {
    await message.confirm(`撤回后「${row.name}」变为草稿，考生不能再看到，确认撤回吗？`)
  } catch {
    return
  }
  // 发起撤回
  await withdrawExam(row.id)
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 公布成绩 */
async function handlePublishScore(row: ExamExaminationRespVO) {
  try {
    await message.confirm(`公布后，考生可以看到「${row.name}」的成绩，并自动颁发证书，确认公布吗？`)
  } catch {
    return
  }
  // 发起公布
  await publishExamScore(row.id)
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 复制考试 */
async function handleCopy(row: ExamExaminationRespVO) {
  try {
    await message.confirm(`确认要复制「${row.name}」吗？`)
  } catch {
    return
  }
  // 发起复制
  const id = await copyExam(row.id)
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
  await handleForm(id)
}

/** 归档考试 */
async function handleArchive(row: ExamExaminationRespVO) {
  try {
    await message.confirm(`归档后「${row.name}」只能查看，不能再阅卷、改分和勘误，确认归档吗？`)
  } catch {
    return
  }
  // 发起归档
  await archiveExam(row.id)
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 删除考试 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteExam(id)
  message.success('删除成功')
  // 刷新列表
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
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="考试名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入考试名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="考试分类" prop="categoryId">
        <ExamCategorySelect
          v-model="queryParams.categoryId"
          :type="ExamCategoryTypeEnum.EXAM"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="考试状态" prop="displayStatus">
        <ElSelect
          v-model="queryParams.displayStatus"
          placeholder="请选择考试状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_DISPLAY_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="开考时间" prop="startTime">
        <ElDatePicker
          v-model="queryParams.startTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="DEFAULT_TIME_RANGE"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon icon="ep:refresh" class="mr-5px" />
          重置
        </ElButton>
        <ElButton
          v-hasPermi="['exam:examination:create']"
          type="primary"
          plain
          @click="handleForm()"
        >
          <Icon icon="ep:plus" class="mr-5px" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="考试名称" min-width="200" show-overflow-tooltip>
        <template #default="scope">
          <ElButton link type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.name }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="分类" align="center" prop="categoryName" width="110" />
      <ElTableColumn label="起止时间 / 限时" align="center" width="190">
        <template #default="scope">
          <div>{{ formatDateTime(scope.row.startTime) }}</div>
          <div>{{ formatDateTime(scope.row.endTime) }}</div>
          <div class="text-[var(--el-text-color-secondary)]">
            {{ scope.row.durationMinutes ? `限时 ${scope.row.durationMinutes} 分钟` : '不限时' }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="应考 / 已交 / 待阅" align="center" width="150">
        <template #default="scope">
          {{ scope.row.candidateCount }} / {{ scope.row.submittedCount }} /
          {{ scope.row.markingCount }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="证书模板"
        align="center"
        prop="certificateTemplateName"
        width="150"
        show-overflow-tooltip
      />
      <ElTableColumn label="状态" align="center" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.EXAM_DISPLAY_STATUS" :value="scope.row.displayStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="260" fixed="right">
        <template #default="scope">
          <template v-if="scope.row.displayStatus === ExamDisplayStatusEnum.DRAFT">
            <ElButton
              v-hasPermi="['exam:examination:update']"
              link
              type="primary"
              @click="handleForm(scope.row.id)"
            >
              编辑
            </ElButton>
            <ElButton
              v-hasPermi="['exam:examination:publish']"
              link
              type="success"
              @click="handlePublish(scope.row)"
            >
              发布
            </ElButton>
          </template>
          <template v-else>
            <!-- TODO @AI：详情是不是应该在名字上就够了，这里不用重复噢；其它界面也检查下； -->
            <ElButton
              v-hasPermi="['exam:examination:query']"
              link
              type="primary"
              @click="handleDetail(scope.row.id)"
            >
              详情
            </ElButton>
            <template v-if="scope.row.displayStatus !== ExamDisplayStatusEnum.ARCHIVED">
              <ElButton
                v-hasPermi="['exam:examination:update']"
                link
                type="primary"
                @click="handleForm(scope.row.id)"
              >
                编辑
              </ElButton>
              <ElButton
                v-if="
                  scope.row.submittedCount + scope.row.answeringCount === 0 &&
                  scope.row.displayStatus !== ExamDisplayStatusEnum.ENDED
                "
                v-hasPermi="['exam:examination:publish']"
                link
                type="warning"
                @click="handleWithdraw(scope.row)"
              >
                撤回
              </ElButton>
              <ElButton
                v-if="
                  scope.row.scoreVisibleType === ExamScoreVisibleTypeEnum.MANUAL &&
                  !scope.row.scorePublishTime &&
                  scope.row.displayStatus === ExamDisplayStatusEnum.ENDED
                "
                v-hasPermi="['exam:examination:publish']"
                link
                type="success"
                @click="handlePublishScore(scope.row)"
              >
                公布成绩
              </ElButton>
              <ElButton
                v-if="scope.row.displayStatus === ExamDisplayStatusEnum.ENDED"
                v-hasPermi="['exam:examination:publish']"
                link
                type="warning"
                @click="handleArchive(scope.row)"
              >
                归档
              </ElButton>
            </template>
          </template>
          <ElButton
            v-hasPermi="['exam:examination:create']"
            link
            type="primary"
            @click="handleCopy(scope.row)"
          >
            复制
          </ElButton>
          <ElButton
            v-if="scope.row.displayStatus === ExamDisplayStatusEnum.DRAFT"
            v-hasPermi="['exam:examination:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ExamForm ref="formRef" @success="handleRefresh" />
</template>
