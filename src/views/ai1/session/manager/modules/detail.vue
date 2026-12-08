<template>
  <Dialog title="会话明细" v-model="dialogVisible" width="min(1080px, 94vw)">
    <el-descriptions :column="3" :label-width="100" border>
      <el-descriptions-item label="编号">
        {{ session?.id }}
      </el-descriptions-item>
      <el-descriptions-item label="标题" :span="2">
        {{ session?.title }}
      </el-descriptions-item>
      <el-descriptions-item label="Agent">
        {{ session?.agentName || session?.agentId }}
      </el-descriptions-item>
      <el-descriptions-item label="用户">
        {{ session?.userNickname || session?.userId }}
      </el-descriptions-item>
      <el-descriptions-item label="会话模型">
        {{ session?.modelName || 'Agent 默认模型' }}
      </el-descriptions-item>
      <el-descriptions-item label="联网搜索">
        {{ session?.webSearch ? '开启' : '关闭' }}
      </el-descriptions-item>
      <el-descriptions-item label="思考档位">
        {{ getReasoningLevelLabel(session?.reasoningLevel) || '模型默认' }}
      </el-descriptions-item>
      <el-descriptions-item label="消息数">
        {{ session?.messageCount ?? '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">
        {{ formatDate(session?.createTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="最近活跃">
        {{ formatDate(session?.updateTime) }}
      </el-descriptions-item>
    </el-descriptions>

    <el-divider content-position="left">消息正文</el-divider>
    <el-table v-loading="loading" :data="list" row-key="id" max-height="56vh" border>
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="角色" align="center" width="70">
        <template #default="{ row }">
          <dict-tag :type="DICT_TYPE.AI_SESSION_MESSAGE_ROLE" :value="row.role" />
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
            v-if="formatSessionMessageExtraText(row)"
            class="mt-4px break-words text-12px text-[var(--el-text-color-secondary)]"
            >{{ formatSessionMessageExtraText(row) }}</div
          >
          <!-- 子 Agent：下钻查看只读子会话 -->
          <div
            v-for="subAgent in getSessionSubAgents(row)"
            :key="subAgent.sessionId"
            class="mt-4px text-12px"
          >
            <el-link type="primary" :underline="false" @click="openSubAgent(subAgent)">
              子 Agent · {{ subAgent.agentName || subAgent.agentId
              }}{{ subAgent.background ? '（后台）' : '' }} · 子会话 {{ subAgent.sessionId }}
            </el-link>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" width="80">
        <template #default="{ row }">
          <dict-tag :type="DICT_TYPE.AI_SESSION_MESSAGE_STATUS" :value="row.status" />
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
        <template #default="{ row }">{{ formatSessionMessageTokens(row.totalTokens) }}</template>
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
    <!-- 子会话明细：与本弹窗相同，可继续下钻 -->
    <AiSessionDetail ref="subAgentDetailRef" />
  </Dialog>
</template>
<script setup lang="ts">
import { dateFormatter, formatDate } from '@/utils/formatTime'
import { DICT_TYPE } from '@/utils/dict'
import type { AiSessionRespVO } from '@/api/ai1/session'
import type { AiSessionMessageRespVO, SessionMessageSubAgent } from '@/api/ai1/session/message'
import { getSessionMessagePage } from '@/api/ai1/session/message'
import {
  formatSessionMessageExtraText,
  formatSessionMessageTokens,
  getReasoningLevelLabel
} from '@/views/ai1/utils/format'
import { getSessionMessageText, getSessionSubAgents } from '@/views/ai1/utils/session'

/** AI 会话明细弹窗 */
defineOptions({ name: 'AiSessionDetail' })

const dialogVisible = ref(false) // 弹窗的是否展示
const loading = ref(false) // 列表的加载中
const session = ref<AiSessionRespVO>() // 当前会话
const list = ref<AiSessionMessageRespVO[]>([]) // 消息列表，按编号倒序取最新页，页内按时间正序
const total = ref(0) // 消息总数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  sessionId: 0
})
/** 查询消息分页 */
const getList = async () => {
  loading.value = true
  try {
    const data = await getSessionMessagePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 打开弹窗：直接加载消息 */
const open = (row: AiSessionRespVO) => {
  dialogVisible.value = true
  session.value = row
  list.value = []
  total.value = 0
  queryParams.pageNo = 1
  queryParams.sessionId = row.id
  getList()
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 查看子 Agent 会话：子会话只读，按子会话编号加载消息 */
const subAgentDetailRef = ref()
const openSubAgent = (subAgent: SessionMessageSubAgent) => {
  subAgentDetailRef.value?.open({
    id: subAgent.sessionId,
    title: `子 Agent 会话（上层会话 ${session.value?.id}）`,
    agentId: subAgent.agentId,
    agentName: subAgent.agentName,
    userId: session.value?.userId,
    userNickname: session.value?.userNickname
  } as AiSessionRespVO)
}
</script>
