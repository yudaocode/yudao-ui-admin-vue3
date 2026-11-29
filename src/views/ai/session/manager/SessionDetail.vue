<!-- TODO DONE @AI：改为管理界面风格：会话摘要用 el-descriptions，消息用 el-table；正文默认展开，无正文权限时只提示、不请求 -->
<template>
  <Dialog title="会话明细" v-model="dialogVisible" width="min(1080px, 94vw)">
    <el-descriptions :column="3" :label-width="100" border>
      <el-descriptions-item label="编号">{{ session?.id }}</el-descriptions-item>
      <el-descriptions-item label="标题" :span="2">{{ session?.title }}</el-descriptions-item>
      <el-descriptions-item label="Agent">
        {{ session?.agentName || session?.agentId }}
      </el-descriptions-item>
      <el-descriptions-item label="用户">
        {{ session?.userNickname || session?.userId }}
      </el-descriptions-item>
      <el-descriptions-item label="会话模型">
        {{ session?.modelName || 'Agent 默认模型' }}
      </el-descriptions-item>
      <el-descriptions-item label="消息数">{{ session?.messageCount ?? '-' }}</el-descriptions-item>
      <!-- TODO @AI：不要折行，其它地方也检查下 -->
      <el-descriptions-item label="创建时间">{{
        formatDate(session?.createTime)
      }}</el-descriptions-item>
      <el-descriptions-item label="最近活跃">{{
        formatDate(session?.updateTime)
      }}</el-descriptions-item>
    </el-descriptions>

    <el-divider content-position="left">消息正文</el-divider>
    <!-- 正文需单独权限点；没有权限时不请求、不展示正文 -->
    <!-- TODO @AI：不过度，不判断权限哈。 -->
    <template v-if="hasMessagePermi">
      <el-table v-loading="loading" :data="list" row-key="id" max-height="56vh" border>
        <el-table-column label="编号" align="center" prop="id" width="80" />
        <el-table-column label="角色" align="center" width="70">
          <template #default="{ row }">
            <el-tag size="small" :type="isUser(row) ? 'info' : 'primary'">
              {{ isUser(row) ? '用户' : '助手' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="正文" min-width="320">
          <template #default="{ row }">
            <!-- 只读查看：正文按纯文本展示，不渲染 Markdown，不触发图片等外部请求 -->
            <div
              v-if="getSessionMessageText(row)"
              class="whitespace-pre-wrap break-words"
              v-text="getSessionMessageText(row)"
            ></div>
            <span v-else class="text-[var(--el-text-color-placeholder)]">（无正文）</span>
            <!-- 思考、工具、引用只给数量；附件只给文件名 -->
            <div
              v-if="extraText(row)"
              class="mt-4px break-words text-12px text-[var(--el-text-color-secondary)]"
            >
              {{ extraText(row) }}
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="80">
          <template #default="{ row }">
            <el-tag size="small" :type="statusTypeMap[row.status] || 'info'">
              {{ statusLabelMap[row.status] || row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          label="模型"
          align="center"
          prop="model"
          min-width="120"
          show-overflow-tooltip
        />
        <el-table-column label="Token" align="center" width="90">
          <template #default="{ row }">
            {{ row.totalTokens != null ? formatTokenCount(row.totalTokens) : '-' }}
          </template>
        </el-table-column>
        <el-table-column
          label="创建时间"
          align="center"
          prop="createTime"
          :formatter="dateFormatter"
          width="180"
        />
      </el-table>
      <Pagination
        :total="total"
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        @pagination="getList"
      />
    </template>
    <el-alert
      v-else
      title="暂无查看消息正文的权限（ai:session:query-message），消息正文不展示"
      type="warning"
      :closable="false"
      show-icon
    />
  </Dialog>
</template>
<script setup lang="ts">
import { dateFormatter, formatDate } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'
import { Session } from '@/api/ai/session'
import { SessionMessageApi, SessionMessage } from '@/api/ai/session/message'
import {
  AiSessionMessagePartTypeEnum,
  AiSessionMessageRoleEnum,
  AiSessionMessageStatusEnum
} from '@/views/ai/utils/constants'
import { formatTokenCount } from '@/views/ai/utils/format'
import { getSessionMessageText } from '@/views/ai/utils/utils'

/** AI 会话明细弹窗 */
defineOptions({ name: 'AiSessionDetail' })

const dialogVisible = ref(false) // 弹窗的是否展示
const loading = ref(false) // 列表的加载中
const session = ref<Session>() // 当前会话
const list = ref<SessionMessage[]>([]) // 消息列表，按编号倒序取最新页，页内按时间正序
const total = ref(0) // 消息总数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  sessionId: 0
})
// TODO @AI：不用 hasMessagePermi 哈；
const hasMessagePermi = computed(() => checkPermi(['ai:session:query-message'])) // 是否有查看正文的权限

// TODO @AI：通过字典把。
const statusLabelMap: Record<number, string> = {
  [AiSessionMessageStatusEnum.GENERATING]: '生成中',
  [AiSessionMessageStatusEnum.SUCCESS]: '完成',
  [AiSessionMessageStatusEnum.FAILED]: '失败',
  [AiSessionMessageStatusEnum.STOPPED]: '已停止'
} // 状态文案
const statusTypeMap: Record<number, 'primary' | 'success' | 'danger' | 'info'> = {
  [AiSessionMessageStatusEnum.GENERATING]: 'primary',
  [AiSessionMessageStatusEnum.SUCCESS]: 'success',
  [AiSessionMessageStatusEnum.FAILED]: 'danger',
  [AiSessionMessageStatusEnum.STOPPED]: 'info'
} // 状态标签类型

/** 是否用户消息 */
// TODO @AI：弄到 utils 里把。
const isUser = (row: SessionMessage) => row.role === AiSessionMessageRoleEnum.USER

/** 思考、工具、引用的数量，与附件的文件名 */
const extraText = (row: SessionMessage) => {
  const countPart = (type: string) => (row.parts || []).filter((part) => part.type === type).length
  const counts: [string, number][] = [
    // TODO @AI：字典把。
    ['思考', countPart(AiSessionMessagePartTypeEnum.REASONING)],
    ['工具', countPart(AiSessionMessagePartTypeEnum.TOOL)],
    ['知识引用', row.chunks?.length || 0],
    ['联网来源', row.webSearchPages?.length || 0]
  ]
  const texts = counts.filter(([, count]) => count > 0).map(([label, count]) => `${label} ${count}`)
  if (row.attachments?.length) {
    texts.push(`附件：${row.attachments.map((attachment) => attachment.name).join('、')}`)
  }
  return texts.join(' · ')
}

/** 查询消息分页 */
const getList = async () => {
  loading.value = true
  try {
    const data = await SessionMessageApi.getSessionMessagePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 打开弹窗：有正文权限时直接加载消息 */
const open = (row: Session) => {
  dialogVisible.value = true
  session.value = row
  list.value = []
  total.value = 0
  queryParams.pageNo = 1
  queryParams.sessionId = row.id
  if (hasMessagePermi.value) {
    getList()
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗
</script>
