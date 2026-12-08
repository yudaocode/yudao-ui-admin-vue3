<template>
  <doc-alert title="Memory 记忆" url="https://doc.iocoder.cn/ai/memory/" />
  <ContentWrap>
    <div class="mb-16px flex flex-wrap items-center justify-between gap-12px">
      <h2 class="m-0 text-18px font-600">我的记忆</h2>
      <el-input v-model="keyword" class="!w-240px" clearable placeholder="搜索 Agent">
        <template #prefix><Icon icon="ep:search" /></template>
      </el-input>
    </div>
    <el-table v-loading="loading" :data="filteredAgents" empty-text="暂无可编辑记忆的 Agent">
      <el-table-column label="Agent" min-width="180">
        <template #default="{ row }">
          <div class="flex items-center gap-8px">
            <el-avatar :size="28" :src="row.avatar">{{ row.name?.slice(0, 1) }}</el-avatar>
            <span>{{ row.name }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="简介" prop="description" min-width="240" show-overflow-tooltip />
      <el-table-column label="操作" align="right" width="110">
        <template #default="{ row }">
          <el-button link type="primary" @click="openMemory(row)">编辑记忆</el-button>
        </template>
      </el-table-column>
    </el-table>
  </ContentWrap>
  <SessionMemoryDrawer ref="memoryRef" :agent-id="selectedAgentId" />
</template>

<script setup lang="ts">
import type { AiAgentRespVO } from '@/api/ai1/agent'
import { getSimpleAgentList } from '@/api/ai1/agent'
import SessionMemoryDrawer from '@/views/ai1/session/components/SessionMemoryDrawer.vue'

defineOptions({ name: 'AiMemoryMy' })

const loading = ref(false) // 加载中
const keyword = ref('') // Agent 筛选关键词
const agents = ref<AiAgentRespVO[]>([]) // 已开启记忆的可用 Agent
const selectedAgentId = ref<number>() // 当前编辑的 Agent
const memoryRef = ref<InstanceType<typeof SessionMemoryDrawer>>()

const filteredAgents = computed(() => {
  const search = keyword.value.trim().toLowerCase()
  return agents.value.filter((agent) => agent.name.toLowerCase().includes(search))
})

/** 打开个人记忆编辑 */
const openMemory = async (agent: AiAgentRespVO) => {
  selectedAgentId.value = agent.id
  await nextTick()
  await memoryRef.value?.open()
}

/** 加载可用 Agent */
onMounted(async () => {
  loading.value = true
  try {
    agents.value = (await getSimpleAgentList()).filter((agent) => agent.memoryEnabled)
  } finally {
    loading.value = false
  }
})
</script>
