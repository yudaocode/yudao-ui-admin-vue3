<!-- 培训计划列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsPlanPageReqVO, LmsPlanRespVO } from '@/api/lms/plan'

import {
  cancelPlan,
  copyPlan,
  deletePlan,
  finishPlan,
  getPlanPage,
  publishPlan
} from '@/api/lms/plan'
import { DICT_TYPE, LmsPlanStatusEnum } from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'

import PlanDetail from './modules/detail.vue'
import PlanForm from './modules/form.vue'

defineOptions({ name: 'LmsPlan' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<LmsPlanRespVO[]>([])
const queryParams = reactive<LmsPlanPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined,
  trainMode: undefined,
  startTime: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof PlanForm>>()
const detailRef = ref<InstanceType<typeof PlanDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPlanPage(queryParams)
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

/** 新增或编辑计划 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 查看计划详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 确认后变更计划状态 */
async function handleStatusAction(
  row: LmsPlanRespVO,
  content: string,
  api: (id: number) => Promise<boolean>
) {
  try {
    await message.confirm(content)
  } catch {
    return
  }
  await api(row.id)
  message.success('操作成功')
  await handleRefresh()
}

/** 发布计划 */
function handlePublish(row: LmsPlanRespVO) {
  return handleStatusAction(
    row,
    `确认发布培训计划“${row.name}”？发布后将为学员生成学习任务。`,
    publishPlan
  )
}

/** 结束计划 */
function handleFinish(row: LmsPlanRespVO) {
  return handleStatusAction(
    row,
    `确认结束培训计划“${row.name}”？未达到结业条件的学员将记为未结业。`,
    finishPlan
  )
}

/** 取消计划 */
function handleCancel(row: LmsPlanRespVO) {
  return handleStatusAction(row, `确认取消培训计划“${row.name}”？取消后不能恢复。`, cancelPlan)
}

/** 复制计划 */
async function handleCopy(row: LmsPlanRespVO) {
  try {
    await message.confirm('确认复制该培训计划（仅复制基本信息与课程为草稿）？')
  } catch {
    return
  }
  await copyPlan(row.id)
  message.success('复制成功')
  await handleRefresh()
}

/** 删除计划 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deletePlan(id)
  message.success('删除成功')
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap data-testid="lms-plan-search">
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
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
      <ElFormItem label="计划状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择计划状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.LMS_PLAN_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="培训方式" prop="trainMode">
        <ElSelect
          v-model="queryParams.trainMode"
          class="!w-240px"
          clearable
          placeholder="请选择培训方式"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.LMS_PLAN_TRAIN_MODE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="开始时间" prop="startTime">
        <ElDatePicker
          v-model="queryParams.startTime"
          :default-time="DEFAULT_TIME_RANGE"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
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
        <ElButton v-hasPermi="['lms:plan:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap data-testid="lms-plan-table">
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="计划名称" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          <ElLink
            v-if="checkPermi(['lms:plan:query'])"
            type="primary"
            underline="never"
            @click="handleDetail(row.id)"
          >
            {{ row.name }}
          </ElLink>
          <span v-else>{{ row.name }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="培训方式" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.LMS_PLAN_TRAIN_MODE" :value="row.trainMode" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="入班方式" width="110">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.LMS_PLAN_JOIN_MODE" :value="row.joinMode" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="培训时间" width="170">
        <template #default="{ row }">
          <div>{{ formatDateTime(row.startTime) }}</div>
          <div>{{ formatDateTime(row.endTime) }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="人数 / 名额" width="110">
        <template #default="{ row }">
          {{ row.enrolledCount }} / {{ row.maxCount || '不限' }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="负责人" prop="ownerUserNickname" width="100" />
      <ElTableColumn align="center" label="归属部门" min-width="110" prop="deptName" />
      <ElTableColumn align="center" label="状态" width="90">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.LMS_PLAN_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="260">
        <template #default="{ row }">
          <ElButton
            v-if="
              row.status === LmsPlanStatusEnum.DRAFT ||
              row.status === LmsPlanStatusEnum.PUBLISHED
            "
            v-hasPermi="['lms:plan:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-if="row.status === LmsPlanStatusEnum.DRAFT"
            v-hasPermi="['lms:plan:publish']"
            link
            type="success"
            @click="handlePublish(row)"
          >
            发布
          </ElButton>
          <ElButton
            v-if="row.status === LmsPlanStatusEnum.PUBLISHED"
            v-hasPermi="['lms:plan:publish']"
            link
            type="warning"
            @click="handleFinish(row)"
          >
            结束
          </ElButton>
          <ElButton
            v-if="
              row.status === LmsPlanStatusEnum.DRAFT ||
              row.status === LmsPlanStatusEnum.PUBLISHED
            "
            v-hasPermi="['lms:plan:publish']"
            link
            type="danger"
            @click="handleCancel(row)"
          >
            取消
          </ElButton>
          <ElButton v-hasPermi="['lms:plan:create']" link type="primary" @click="handleCopy(row)">
            复制
          </ElButton>
          <ElButton
            v-if="row.status === LmsPlanStatusEnum.DRAFT"
            v-hasPermi="['lms:plan:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            删除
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

  <!-- 表单弹窗 -->
  <PlanForm ref="formRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <PlanDetail ref="detailRef" @change="handleRefresh" />
</template>
