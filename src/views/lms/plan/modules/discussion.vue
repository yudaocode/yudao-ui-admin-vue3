<!-- 培训计划的班级讨论区：主题、回复与 @提及 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsPlanRespVO } from '@/api/lms/plan'
import type {
  LmsPlanDiscussionCreateReqVO,
  LmsPlanDiscussionMemberRespVO,
  LmsPlanDiscussionPageReqVO,
  LmsPlanDiscussionRespVO
} from '@/api/lms/plan/discussion'

import {
  createPlanDiscussion,
  deletePlanDiscussion,
  getPlanDiscussionMemberList,
  getPlanDiscussionPage,
  getPlanDiscussionReplyList,
  updatePlanDiscussionHidden,
  updatePlanDiscussionTop
} from '@/api/lms/plan/discussion'
import { cloneDeep } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { PlanDiscussionMemberSelect } from '@/views/lms/plan/components'

import DiscussionForm from './discussion-form.vue'

/** 回复表单 */
type ReplyFormData = Pick<LmsPlanDiscussionCreateReqVO, 'content' | 'mentionUserIds'>

defineOptions({ name: 'LmsPlanDiscussion' })

const props = defineProps<{ plan: LmsPlanRespVO }>()

const message = useMessage()

const loading = ref(false)
const total = ref(0)
const list = ref<LmsPlanDiscussionRespVO[]>([])
const queryParams = reactive<LmsPlanDiscussionPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  planId: props.plan.id,
  keyword: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof DiscussionForm>>()
const members = ref<LmsPlanDiscussionMemberRespVO[]>([]) // 可 @提及的成员

const expandedId = ref<number>() // 展开回复的主题编号
const replyLoading = ref(false)
const replyList = ref<LmsPlanDiscussionRespVO[]>([])
const replyFormLoading = ref(false)
const defaultReplyData: ReplyFormData = {
  content: '',
  mentionUserIds: []
}
const replyFormData = ref<ReplyFormData>(cloneDeep(defaultReplyData))

/** 刷新主题列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPlanDiscussionPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索主题列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  resetReplyState()
  await handleRefresh()
}

/** 翻页时收起回复区后刷新 */
async function handlePagination() {
  resetReplyState()
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 发起讨论 */
function handleForm() {
  formRef.value?.open(props.plan.id)
}

/** 删除主题或回复 */
async function handleDelete(item: LmsPlanDiscussionRespVO) {
  const isTopic = !item.parentId
  try {
    await message.delConfirm(
      isTopic ? '确认删除该主题？主题下的回复将一并删除。' : '确认删除该回复？'
    )
  } catch {
    return
  }
  await deletePlanDiscussion(item.id)
  message.success('删除成功')
  if (!isTopic) {
    await handleChange(item)
    return
  }
  if (expandedId.value === item.id) {
    resetReplyState()
  }
  // 删除当前页最后一条主题时，回退到上一页
  if (list.value.length === 1 && queryParams.pageNo && queryParams.pageNo > 1) {
    queryParams.pageNo -= 1
  }
  await handleRefresh()
}

/** 置顶或取消置顶主题 */
async function handleTop(item: LmsPlanDiscussionRespVO) {
  await updatePlanDiscussionTop(item.id, !item.top)
  message.success(item.top ? '已取消置顶' : '置顶成功')
  await handleRefresh()
}

/** 隐藏或恢复主题、回复 */
async function handleHidden(item: LmsPlanDiscussionRespVO) {
  await updatePlanDiscussionHidden(item.id, !item.hidden)
  message.success(item.hidden ? '恢复成功' : '隐藏成功')
  await handleChange(item)
}

/** 主题或回复变更后刷新：回复变更时同步刷新回复区 */
async function handleChange(item: LmsPlanDiscussionRespVO) {
  if (item.parentId && expandedId.value === item.parentId) {
    await Promise.all([getReplyList(item.parentId), handleRefresh()])
    return
  }
  await handleRefresh()
}

/** 展开或收起主题回复 */
async function handleToggleReply(topic: LmsPlanDiscussionRespVO) {
  if (expandedId.value === topic.id) {
    expandedId.value = undefined
    return
  }
  expandedId.value = topic.id
  replyList.value = []
  resetReplyForm()
  await getReplyList(topic.id)
}

/** 加载主题回复，按后端返回顺序（编号升序）展示 */
async function getReplyList(topicId: number) {
  replyLoading.value = true
  try {
    replyList.value = await getPlanDiscussionReplyList(topicId)
  } finally {
    replyLoading.value = false
  }
}

/** 发送回复 */
async function submitReply(topic: LmsPlanDiscussionRespVO) {
  if (!replyFormData.value.content.trim()) {
    message.warning('回复内容不能为空')
    return
  }
  replyFormLoading.value = true
  try {
    await createPlanDiscussion({
      planId: props.plan.id,
      parentId: topic.id,
      content: replyFormData.value.content,
      mentionUserIds: replyFormData.value.mentionUserIds
    })
    message.success('回复成功')
    resetReplyForm()
    await Promise.all([getReplyList(topic.id), handleRefresh()])
  } finally {
    replyFormLoading.value = false
  }
}

/** 重置回复表单 */
function resetReplyForm() {
  replyFormData.value = cloneDeep(defaultReplyData)
}

/** 收起回复区，并清空回复列表与回复表单 */
function resetReplyState() {
  expandedId.value = undefined
  replyList.value = []
  resetReplyForm()
}

/** 获取非空的 @提及昵称，过滤已删除用户 */
function getMentionNames(item: LmsPlanDiscussionRespVO) {
  return item.mentionUserNicknames?.filter((name) => !!name) ?? []
}

/** 加载可 @提及的成员 */
async function getMemberList() {
  members.value = await getPlanDiscussionMemberList(props.plan.id)
}

/** 初始化 */
onMounted(async () => {
  await Promise.all([handleQuery(), getMemberList()])
})
</script>

<template>
  <div data-testid="lms-plan-discussion-tab">
    <!-- 搜索 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      label-width="68px"
      @submit.prevent
    >
      <ElFormItem label="关键字" prop="keyword">
        <ElInput
          v-model="queryParams.keyword"
          class="!w-240px"
          clearable
          placeholder="请输入标题或正文关键字"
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
          data-testid="lms-plan-discussion-create-btn"
          plain
          type="primary"
          @click="handleForm"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          发起讨论
        </ElButton>
      </ElFormItem>
    </ElForm>

    <!-- 主题流 -->
    <div v-loading="loading" class="min-h-200px">
      <ElEmpty v-if="!loading && !list.length" description="暂无讨论" />
      <div
        v-for="item in list"
        :key="item.id"
        :class="{ 'opacity-60': item.hidden }"
        class="mb-12px border border-[var(--el-border-color-lighter)] rounded-4px border-solid p-12px"
      >
        <div class="flex items-center gap-8px">
          <ElAvatar :size="32" :src="item.avatar">{{ item.nickname?.slice(0, 1) }}</ElAvatar>
          <div class="min-w-0">
            <div class="font-bold">{{ item.nickname }}</div>
            <div class="text-12px text-[var(--el-text-color-secondary)]">
              {{ formatDateTime(item.createTime) }}
            </div>
          </div>
          <ElTag v-if="item.top" size="small" type="warning">置顶</ElTag>
          <ElTag v-if="item.hidden" size="small" type="info">已隐藏</ElTag>
          <div class="ml-auto flex items-center">
            <ElButton
              v-if="!item.hidden"
              v-hasPermi="['lms:plan:update']"
              link
              type="warning"
              @click="handleTop(item)"
            >
              {{ item.top ? '取消置顶' : '置顶' }}
            </ElButton>
            <ElButton
              v-hasPermi="['lms:plan:update']"
              link
              type="primary"
              @click="handleHidden(item)"
            >
              {{ item.hidden ? '恢复' : '隐藏' }}
            </ElButton>
            <ElButton
              v-hasPermi="['lms:plan:update']"
              link
              type="danger"
              @click="handleDelete(item)"
            >
              删除
            </ElButton>
          </div>
        </div>
        <div class="mt-8px text-15px font-bold">{{ item.title }}</div>
        <div class="mt-6px whitespace-pre-wrap text-14px leading-22px">{{ item.content }}</div>
        <div v-if="getMentionNames(item).length" class="mt-8px flex flex-wrap gap-6px">
          <ElTag v-for="(name, index) in getMentionNames(item)" :key="index" size="small">
            @{{ name }}
          </ElTag>
        </div>
        <div
          class="mt-8px flex items-center gap-12px text-12px text-[var(--el-text-color-secondary)]"
        >
          <span>回复 {{ item.replyCount }}</span>
          <span v-if="item.lastReplyTime">最后回复 {{ formatDateTime(item.lastReplyTime) }}</span>
          <ElButton class="ml-auto" link type="primary" @click="handleToggleReply(item)">
            {{ expandedId === item.id ? '收起回复' : '展开回复' }}
          </ElButton>
        </div>

        <!-- 回复区 -->
        <div
          v-if="expandedId === item.id"
          v-loading="replyLoading"
          class="mt-12px rounded-4px bg-[var(--el-fill-color-light)] p-12px"
        >
          <div v-if="!replyLoading && !replyList.length" class="mb-12px text-center text-13px">
            暂无回复
          </div>
          <div
            v-for="reply in replyList"
            :key="reply.id"
            :class="{ 'opacity-60': reply.hidden }"
            class="mb-12px border-b border-b-[var(--el-border-color-lighter)] border-b-solid pb-12px"
          >
            <div class="flex items-center gap-8px">
              <ElAvatar :size="24" :src="reply.avatar">{{ reply.nickname?.slice(0, 1) }}</ElAvatar>
              <span class="font-bold">{{ reply.nickname }}</span>
              <span class="text-12px text-[var(--el-text-color-secondary)]">
                {{ formatDateTime(reply.createTime) }}
              </span>
              <ElTag v-if="reply.hidden" size="small" type="info">已隐藏</ElTag>
              <div class="ml-auto flex items-center">
                <ElButton
                  v-hasPermi="['lms:plan:update']"
                  link
                  type="primary"
                  @click="handleHidden(reply)"
                >
                  {{ reply.hidden ? '恢复' : '隐藏' }}
                </ElButton>
                <ElButton
                  v-hasPermi="['lms:plan:update']"
                  link
                  type="danger"
                  @click="handleDelete(reply)"
                >
                  删除
                </ElButton>
              </div>
            </div>
            <div class="mt-6px whitespace-pre-wrap pl-32px text-14px">{{ reply.content }}</div>
            <div v-if="getMentionNames(reply).length" class="mt-6px flex flex-wrap gap-6px pl-32px">
              <ElTag v-for="(name, index) in getMentionNames(reply)" :key="index" size="small">
                @{{ name }}
              </ElTag>
            </div>
          </div>
          <!-- 回复输入 -->
          <div
            v-if="!item.hidden"
            v-loading="replyFormLoading"
            v-hasPermi="['lms:plan:update']"
            data-testid="lms-plan-discussion-reply-form"
          >
            <ElInput
              v-model="replyFormData.content"
              :rows="2"
              maxlength="2000"
              placeholder="请输入回复内容"
              show-word-limit
              type="textarea"
            />
            <div class="mt-8px flex items-center gap-8px">
              <PlanDiscussionMemberSelect
                v-model="replyFormData.mentionUserIds"
                :options="members"
                class="!w-320px"
              />
              <ElButton
                :disabled="replyFormLoading"
                class="ml-auto"
                type="primary"
                @click="submitReply(item)"
              >
                发送回复
              </ElButton>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handlePagination"
    />

    <!-- 表单弹窗：发起讨论 -->
    <DiscussionForm ref="formRef" :members="members" @success="handleQuery" />
  </div>
</template>
