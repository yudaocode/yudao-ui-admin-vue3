<script lang="ts" setup>
import type {
  PmsKnowledgeDocumentCommentRespVO,
  PmsKnowledgeDocumentCommentSaveReqVO
} from '@/api/pms/kb/interaction/comment'

import {
  createKnowledgeDocumentComment,
  deleteKnowledgeDocumentComment,
  getKnowledgeDocumentCommentList
} from '@/api/pms/kb/interaction/comment'
import { useUserStore } from '@/store/modules/user'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'PmsKnowledgeDocumentComment' })
const props = defineProps<{ documentId: number }>()

const message = useMessage()
const { t } = useI18n()

const loginUserId = computed(() => useUserStore().getUser.id)
const loading = ref(false)
const submitting = ref(false)
const comments = ref<PmsKnowledgeDocumentCommentRespVO[]>([])
const newContent = ref('')
const replyMainId = ref<number>() // 当前回复的主评论编号
const replyUserId = ref<number>()
const replyUserName = ref('')
const replyContent = ref('')
const commentCount = computed(() =>
  comments.value.reduce((count, comment) => count + 1 + (comment.children?.length || 0), 0)
) // 评论总数（包含回复）

/** 加载评论列表 */
async function getList() {
  loading.value = true
  try {
    comments.value = await getKnowledgeDocumentCommentList(props.documentId)
  } finally {
    loading.value = false
  }
}

/** 发表评论 */
async function submitRootComment() {
  // 校验评论内容
  if (!newContent.value.trim()) {
    message.warning('请输入评论内容')
    return
  }
  submitting.value = true
  try {
    // 提交请求
    const data: PmsKnowledgeDocumentCommentSaveReqVO = {
      documentId: props.documentId,
      content: newContent.value
    }
    await createKnowledgeDocumentComment(data)
    message.success('评论成功')
    newContent.value = ''
    await getList()
  } finally {
    submitting.value = false
  }
}

/** 开始回复评论 */
function startReply(
  mainComment: PmsKnowledgeDocumentCommentRespVO,
  targetComment: PmsKnowledgeDocumentCommentRespVO
) {
  replyMainId.value = mainComment.id
  replyUserId.value = targetComment.userId
  replyUserName.value = targetComment.userName || ''
  replyContent.value = ''
}

/** 取消回复评论 */
function cancelReply() {
  replyMainId.value = undefined
  replyUserId.value = undefined
  replyUserName.value = ''
  replyContent.value = ''
}

/** 提交评论回复 */
async function submitReply() {
  // 校验回复内容和主评论
  if (!replyContent.value.trim() || !replyMainId.value) {
    message.warning('请输入回复内容')
    return
  }
  submitting.value = true
  try {
    // 提交请求
    const data: PmsKnowledgeDocumentCommentSaveReqVO = {
      documentId: props.documentId,
      mainId: replyMainId.value,
      replyUserId: replyUserId.value,
      content: replyContent.value
    }
    await createKnowledgeDocumentComment(data)
    message.success('回复成功')
    cancelReply()
    await getList()
  } finally {
    submitting.value = false
  }
}

/** 删除评论 */
async function handleDelete(comment: PmsKnowledgeDocumentCommentRespVO) {
  try {
    await message.delConfirm('确认删除这条评论吗？')
  } catch {
    return
  }
  // 发起删除
  await deleteKnowledgeDocumentComment(comment.id)
  message.success(t('common.delSuccess'))
  await getList()
}

watch(
  () => props.documentId,
  () => getList(),
  { immediate: true }
)
</script>

<template>
  <!-- 文档评论 -->
  <ElDivider content-position="left">
    {{ commentCount ? `评论（${commentCount}）` : '评论' }}
  </ElDivider>
  <div v-loading="loading">
    <!-- 发表评论 -->
    <div class="mb-16px">
      <ElInput
        v-model="newContent"
        :rows="2"
        maxlength="2000"
        placeholder="请输入评论内容"
        show-word-limit
        type="textarea"
      />
      <div class="mt-8px flex justify-end">
        <ElButton :loading="submitting" type="primary" @click="submitRootComment">
          发表评论
        </ElButton>
      </div>
    </div>
    <ElEmpty v-if="comments.length === 0" :image-size="72" description="暂无评论" />
    <!-- 评论列表 -->
    <div
      v-for="comment in comments"
      :key="comment.id"
      class="flex gap-12px border-b border-[var(--el-border-color-lighter)] py-16px text-14px leading-[1.6]"
    >
      <ElAvatar :size="32" class="knowledge-comment-avatar shrink-0">
        {{ comment.userName?.slice(0, 1) }}
      </ElAvatar>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-10px">
          <span class="font-500">{{ comment.userName }}</span>
          <span class="text-12px text-[var(--el-text-color-secondary)]">
            {{ formatDateTime(comment.createTime) }}
          </span>
        </div>
        <div class="mt-6px whitespace-pre-wrap break-all">{{ comment.content }}</div>
        <div class="mt-6px flex items-center gap-12px">
          <ElButton
            v-if="comment.userId === loginUserId"
            class="!ml-0"
            link
            type="danger"
            @click="handleDelete(comment)"
          >
            删除
          </ElButton>
          <ElButton link type="primary" @click="startReply(comment, comment)">回复</ElButton>
        </div>
        <!-- 评论回复 -->
        <div
          v-for="reply in comment.children"
          :key="reply.id"
          class="mt-12px flex gap-10px rounded-4px bg-[var(--el-fill-color-light)] px-16px py-12px"
        >
          <ElAvatar :size="28" class="knowledge-comment-avatar shrink-0">
            {{ reply.userName?.slice(0, 1) }}
          </ElAvatar>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-10px">
              <span class="font-500">{{ reply.userName }}</span>
              <span class="text-12px text-[var(--el-text-color-secondary)]">
                {{ formatDateTime(reply.createTime) }}
              </span>
            </div>
            <div
              v-if="reply.replyUserName"
              class="mt-4px text-12px text-[var(--el-text-color-secondary)]"
            >
              回复 @{{ reply.replyUserName }}
            </div>
            <div class="mt-4px whitespace-pre-wrap break-all">{{ reply.content }}</div>
            <div class="mt-6px flex items-center gap-12px">
              <ElButton
                v-if="reply.userId === loginUserId"
                class="!ml-0"
                link
                type="danger"
                @click="handleDelete(reply)"
              >
                删除
              </ElButton>
              <ElButton link type="primary" @click="startReply(comment, reply)">回复</ElButton>
            </div>
          </div>
        </div>
        <!-- 回复评论 -->
        <div v-if="replyMainId === comment.id" class="mt-8px flex gap-8px">
          <ElInput
            v-model="replyContent"
            :placeholder="`回复 ${replyUserName}`"
            maxlength="2000"
            @keyup.enter="submitReply"
          />
          <ElButton :loading="submitting" type="primary" @click="submitReply">回复</ElButton>
          <ElButton @click="cancelReply">取消</ElButton>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.knowledge-comment-avatar {
  --el-avatar-bg-color: var(--el-color-primary);

  color: #fff;
}
</style>
