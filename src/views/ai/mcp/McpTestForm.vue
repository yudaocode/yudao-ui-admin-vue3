<template>
  <Dialog title="测试连接与工具选择" v-model="dialogVisible" width="800px">
    <div v-loading="loading" class="min-h-120px">
      <template v-if="result">
        <!-- 连通结论 -->
        <el-alert
          :type="result.connectable ? 'success' : 'error'"
          :title="result.connectable ? '连接成功' : '连接失败'"
          :closable="false"
          show-icon
        />
        <!-- 测试明细 -->
        <el-descriptions :column="2" :label-width="100" border class="mt-12px">
          <el-descriptions-item label="是否连通">
            <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="result.connectable" />
          </el-descriptions-item>
          <el-descriptions-item label="耗时">{{ result.elapsedMs }} ms</el-descriptions-item>
          <el-descriptions-item label="服务名称">
            {{ result.serverName || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="服务版本">
            {{ result.serverVersion || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="测试过程" :span="2">
            <span class="whitespace-pre-wrap break-all">{{ result.message || '-' }}</span>
          </el-descriptions-item>
          <el-descriptions-item v-if="result.instructions" label="服务说明" :span="2">
            <MarkdownView :content="result.instructions" />
          </el-descriptions-item>
        </el-descriptions>
        <!-- 工具列表 -->
        <template v-if="result.connectable">
          <el-divider content-position="left">
            工具列表（{{ result.toolCount }}）· 勾选允许 Agent 使用的工具，默认全不选
          </el-divider>
          <el-table
            ref="toolTableRef"
            :data="result.tools"
            :stripe="true"
            border
            max-height="340"
            :show-overflow-tooltip="true"
            row-key="name"
            @selection-change="handleSelectionChange"
          >
            <template #empty>
              <el-empty description="未发现可用工具" />
            </template>
            <el-table-column type="selection" width="50" align="center" />
            <el-table-column label="序号" type="index" width="60" align="center" />
            <el-table-column label="工具名称" prop="name" min-width="140" align="center" />
            <el-table-column label="标题" prop="title" min-width="110" align="center" />
            <el-table-column label="介绍" prop="description" min-width="220" align="center" />
          </el-table>
        </template>
      </template>
    </div>
    <template #footer>
      <el-button
        v-if="result?.connectable"
        v-hasPermi="['ai:mcp:update']"
        type="primary"
        :loading="saving"
        @click="saveAllowedTools"
      >
        保存允许的工具
      </el-button>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import { DICT_TYPE } from '@/utils/dict'
import MarkdownView from '@/components/MarkdownView/index.vue'
import { McpApi, McpConnect, McpTool } from '@/api/ai/mcp'

/** AI MCP 测试连接与工具选择弹窗：测试成功后刷新工具快照，并在此勾选允许的工具 */
defineOptions({ name: 'AiMcpTestForm' })

const message = useMessage() // 消息弹窗
const emit = defineEmits(['success']) // 测试成功后会刷新工具快照，通知列表刷新
const dialogVisible = ref(false) // 弹窗的是否展示
const loading = ref(false) // 测试的加载中
const saving = ref(false) // 保存允许的工具中
const result = ref<McpConnect>() // 测试结果
const mcpId = ref<number>() // 当前 MCP 编号
const toolTableRef = ref() // 工具表格
const selectedTools = ref<McpTool[]>([]) // 勾选的工具

const handleSelectionChange = (rows: McpTool[]) => {
  selectedTools.value = rows
}

/** 打开弹窗 */
const open = async (id: number) => {
  dialogVisible.value = true
  mcpId.value = id
  result.value = undefined
  selectedTools.value = []
  loading.value = true
  try {
    result.value = await McpApi.testMcp(id)
    if (result.value.connectable) {
      emit('success')
      // 回显已允许的工具
      const mcp = await McpApi.getMcpMy(id)
      await nextTick()
      const allowed = new Set(mcp?.allowedTools ?? [])
      toolTableRef.value?.clearSelection()
      result.value.tools?.forEach((tool) => {
        if (allowed.has(tool.name)) {
          toolTableRef.value?.toggleRowSelection(tool, true)
        }
      })
    }
  } finally {
    loading.value = false
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 保存允许的工具 */
const saveAllowedTools = async () => {
  saving.value = true
  try {
    await McpApi.updateMcpMy({
      id: mcpId.value!,
      allowedTools: selectedTools.value.map((tool) => tool.name)
    })
    message.success('保存成功')
    emit('success')
    dialogVisible.value = false
  } finally {
    saving.value = false
  }
}
</script>
