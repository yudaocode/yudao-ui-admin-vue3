<!-- 培训计划的历史公告流 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsPlanRespVO } from '@/api/lms/plan'
import type { LmsPlanNoticePageReqVO, LmsPlanNoticeRespVO } from '@/api/lms/plan/notice'

import { deletePlanNotice, getPlanNoticePage, updatePlanNoticeTop } from '@/api/lms/plan/notice'
import { formatDateTime } from '@/utils/date'

import NoticeForm from './notice-form.vue'

defineOptions({ name: 'LmsPlanNotice' })

const props = defineProps<{ plan: LmsPlanRespVO }>()
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const loading = ref(false)
const total = ref(0)
const list = ref<LmsPlanNoticeRespVO[]>([])
const queryParams = reactive<LmsPlanNoticePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  planId: props.plan.id,
  title: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof NoticeForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPlanNoticePage(queryParams)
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

/** 发布或编辑公告 */
function handleForm(row?: LmsPlanNoticeRespVO) {
  formRef.value?.open(props.plan.id, row)
}

/** 公告变更后刷新列表，并通知父组件刷新计划 */
async function handleSuccess() {
  await handleRefresh()
  emit('change')
}

/** 删除公告 */
async function handleDelete(row: LmsPlanNoticeRespVO) {
  try {
    await message.delConfirm(`确认删除公告“${row.title}”？`)
  } catch {
    return
  }
  await deletePlanNotice(row.id)
  message.success('删除成功')
  // 删除当前页最后一条公告时，回退到上一页
  if (list.value.length === 1 && queryParams.pageNo && queryParams.pageNo > 1) {
    queryParams.pageNo -= 1
  }
  await handleSuccess()
}

/** 置顶或取消置顶公告 */
async function handleTop(row: LmsPlanNoticeRespVO) {
  await updatePlanNoticeTop(row.id, !row.top)
  message.success(row.top ? '已取消置顶' : '置顶成功')
  await handleSuccess()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <div data-testid="lms-plan-notice-tab">
    <!-- 搜索 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      label-width="68px"
      @submit.prevent
    >
      <ElFormItem label="公告标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          class="!w-240px"
          clearable
          placeholder="请输入公告标题"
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
        <ElButton
          v-hasPermi="['lms:plan:update']"
          data-testid="lms-plan-notice-create-btn"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          发布公告
        </ElButton>
      </ElFormItem>
    </ElForm>

    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="公告" min-width="320">
        <template #default="{ row }">
          <div class="mb-4px flex items-center gap-6px">
            <ElTag v-if="row.top" size="small" type="warning">置顶</ElTag>
            <span class="font-bold">{{ row.title }}</span>
          </div>
          <div class="whitespace-pre-wrap text-13px text-[var(--el-text-color-regular)]">
            {{ row.content }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="发布人" prop="publisherUserNickname" width="110" />
      <ElTableColumn align="center" label="发布时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="广播状态" width="120">
        <template #default="{ row }">
          <ElTag v-if="row.sendNotify" size="small" type="success">
            已广播 {{ row.notifyCount }} 人
          </ElTag>
          <ElTag v-else size="small" type="info">仅展示</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="170">
        <template #default="{ row }">
          <ElButton v-hasPermi="['lms:plan:update']" link type="primary" @click="handleForm(row)">
            编辑
          </ElButton>
          <ElButton v-hasPermi="['lms:plan:update']" link type="warning" @click="handleTop(row)">
            {{ row.top ? '取消置顶' : '置顶' }}
          </ElButton>
          <ElButton v-hasPermi="['lms:plan:update']" link type="danger" @click="handleDelete(row)">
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

    <!-- 表单弹窗：发布/编辑公告 -->
    <NoticeForm ref="formRef" @success="handleSuccess" />
  </div>
</template>
