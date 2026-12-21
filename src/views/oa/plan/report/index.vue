<!-- 工作计划报表页 -->
<script setup lang="ts">
import type { Dayjs } from 'dayjs'
import type { FormInstance, FormRules } from 'element-plus'
import type { OaPlanReportRespVO } from '@/api/oa/plan'

import dayjs from 'dayjs'

import { DICT_TYPE, OA_PLAN_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { addPlanComment, getPlanReportPage } from '@/api/oa/plan'
import { formatDate } from '@/utils/date'

defineOptions({ name: 'OaPlanReport' })

const message = useMessage() // 消息弹窗
const loading = ref(true) // 列表加载中
const list = ref<OaPlanReportRespVO[]>([]) // 工作计划报表列表
const total = ref(0) // 列表总数
const periodDate = ref(dayjs().format('YYYY-MM-DD')) // 统计日期，周计划归一到周一，月计划归一到月初
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  userName: undefined,
  type: OA_PLAN_TYPE.DAY as number,
  createTime: [] as string[]
}) // 查询参数
const queryFormRef = ref<FormInstance>() // 搜索表单 Ref

const commentDialogVisible = ref(false) // 点评弹窗是否显示
const commentLoading = ref(false) // 点评提交中
const commentFormRef = ref<FormInstance>() // 点评表单 Ref
const commentFormData = ref({ id: 0, comment: '' }) // 点评表单数据
const commentFormRules = reactive<FormRules>({
  comment: [{ required: true, whitespace: true, message: '点评内容不能为空', trigger: 'blur' }]
}) // 点评表单校验规则

/** 查询工作计划报表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPlanReportPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  queryParams.type = OA_PLAN_TYPE.DAY
  periodDate.value = dayjs().format('YYYY-MM-DD')
  updatePeriod()
  handleQuery()
}

/** 切换计划类型 */
function handleTypeChange() {
  periodDate.value = dayjs().format('YYYY-MM-DD')
  updatePeriod()
  handleQuery()
}

/** 切换上一个或下一个统计周期 */
function handlePeriodChange(step: number) {
  const unit =
    queryParams.type === OA_PLAN_TYPE.DAY
      ? 'day'
      : queryParams.type === OA_PLAN_TYPE.WEEK
        ? 'week'
        : 'month'
  periodDate.value = dayjs(periodDate.value).add(step, unit).format('YYYY-MM-DD')
  updatePeriod()
  handleQuery()
}

/** 选择统计日期 */
function handlePeriodDateChange() {
  updatePeriod()
  handleQuery()
}

/** 更新统计周期 */
function updatePeriod() {
  const beginTime = getPeriodBeginTime(dayjs(periodDate.value))
  periodDate.value = beginTime.format('YYYY-MM-DD')
  const endTime =
    queryParams.type === OA_PLAN_TYPE.DAY
      ? beginTime
      : queryParams.type === OA_PLAN_TYPE.WEEK
        ? beginTime.add(6, 'day')
        : beginTime.endOf('month')
  queryParams.createTime = [
    formatDate(beginTime.startOf('day'), 'YYYY-MM-DD HH:mm:ss'),
    formatDate(endTime.endOf('day'), 'YYYY-MM-DD HH:mm:ss')
  ]
}

/** 获得统计周期开始时间 */
function getPeriodBeginTime(date: Dayjs) {
  if (queryParams.type === OA_PLAN_TYPE.DAY) {
    return date.startOf('day')
  }
  if (queryParams.type === OA_PLAN_TYPE.WEEK) {
    // 周报固定从周一开始，周日归入当前周
    const dayOfWeek = date.day()
    return date.subtract(dayOfWeek === 0 ? 6 : dayOfWeek - 1, 'day').startOf('day')
  }
  return date.startOf('month')
}

/** 打开点评表单 */
function openCommentForm(planId: number) {
  commentFormRef.value?.resetFields()
  commentFormData.value = { id: planId, comment: '' }
  commentDialogVisible.value = true
}

/** 提交计划点评 */
async function submitComment() {
  // 1. 校验点评内容
  const valid = await commentFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 2. 提交请求
  commentLoading.value = true
  try {
    await addPlanComment(commentFormData.value.id, commentFormData.value.comment.trim())
    message.success('点评成功')
    commentDialogVisible.value = false
    // 3. 刷新报表
    await handleRefresh()
  } finally {
    commentLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  updatePeriod()
  handleRefresh()
})
</script>

<template>
  <doc-alert
    title="【协作】日程、任务、计划与汇报"
    url="https://doc.iocoder.cn/oa/collaboration/work/"
  />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="成员姓名" prop="userName">
        <ElInput
          v-model="queryParams.userName"
          clearable
          class="!w-240px"
          placeholder="请输入成员姓名"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="计划类型" prop="type">
        <ElRadioGroup v-model="queryParams.type" @change="handleTypeChange">
          <ElRadioButton
            v-for="item in getIntDictOptions(DICT_TYPE.OA_PLAN_TYPE)"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </ElRadioButton>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="统计周期">
        <ElDatePicker
          v-model="periodDate"
          :type="queryParams.type === OA_PLAN_TYPE.MONTH ? 'month' : 'date'"
          :format="queryParams.type === OA_PLAN_TYPE.MONTH ? 'YYYY-MM' : 'YYYY-MM-DD'"
          value-format="YYYY-MM-DD"
          :clearable="false"
          placeholder="请选择统计日期"
          class="!w-240px"
          @change="handlePeriodDateChange"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handlePeriodChange(-1)">上一周期</ElButton>
        <ElButton @click="handlePeriodChange(1)">下一周期</ElButton>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 报表列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="部门" prop="deptName" min-width="120" />
      <ElTableColumn label="成员" prop="userName" min-width="110" />
      <ElTableColumn label="计划" min-width="260">
        <template #default="scope">
          <template v-if="scope.row.planId">
            <div class="font-medium">
              <span v-if="scope.row.label">【{{ scope.row.label }}】</span>{{ scope.row.title }}
            </div>
            <div class="mt-4px whitespace-pre-line text-13px text-gray-500">
              {{ scope.row.content }}
            </div>
            <div v-if="scope.row.fileUrls?.length" class="mt-4px">
              <ElLink
                v-for="(fileUrl, index) in scope.row.fileUrls"
                :key="fileUrl"
                :href="fileUrl"
                class="mr-10px"
                target="_blank"
                type="primary"
              >
                附件 {{ Number(index) + 1 }}
              </ElLink>
            </div>
          </template>
          <span v-else class="text-gray-400">未提交</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" width="90">
        <template #default="scope">
          <dict-tag
            v-if="scope.row.planId"
            :type="DICT_TYPE.OA_PLAN_STATUS"
            :value="scope.row.status"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="总结" prop="summary" min-width="180" show-overflow-tooltip />
      <ElTableColumn label="点评" min-width="180">
        <template #default="scope">
          <div class="whitespace-pre-line">{{ scope.row.comment }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" width="90" fixed="right">
        <template #default="scope">
          <ElButton
            v-if="scope.row.planId"
            type="primary"
            link
            v-hasPermi="['oa:plan:comment']"
            @click="openCommentForm(scope.row.planId)"
          >
            点评
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>
  <!-- 计划点评表单 -->
  <Dialog v-model="commentDialogVisible" title="点评工作计划" width="560px">
    <ElForm
      ref="commentFormRef"
      v-loading="commentLoading"
      :model="commentFormData"
      :rules="commentFormRules"
      label-width="80px"
    >
      <ElFormItem label="点评内容" prop="comment">
        <ElInput
          v-model="commentFormData.comment"
          type="textarea"
          :rows="5"
          maxlength="1000"
          placeholder="请输入本次点评内容"
          show-word-limit
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="commentLoading" @click="submitComment">确 定</ElButton>
      <ElButton @click="commentDialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
