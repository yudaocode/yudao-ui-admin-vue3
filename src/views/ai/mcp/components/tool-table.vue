<!-- MCP 工具列表：只读展示接口返回的工具，市场与预览共用 -->
<script setup lang="ts">
import type { AiMcpTool } from '@/api/ai/mcp'

defineOptions({ name: 'AiMcpToolTable' })

withDefaults(
  defineProps<{
    tools?: AiMcpTool[] // 工具列表
    allowedTools?: string[] // 允许使用的工具名
    showAllowed?: boolean // 是否展示“允许使用”列
    emptyText?: string // 无数据时的提示
    maxHeight?: number | string // 最大高度
  }>(),
  {
    showAllowed: false,
    emptyText: '暂无可用工具',
    maxHeight: 360
  }
)
</script>

<template>
  <ElTable
    :data="tools || []"
    :stripe="true"
    border
    :max-height="maxHeight"
    :show-overflow-tooltip="true"
  >
    <template #empty>
      <ElEmpty :description="emptyText" />
    </template>
    <ElTableColumn label="序号" type="index" width="60" align="center" />
    <ElTableColumn label="工具名称" prop="name" min-width="140" align="center" />
    <ElTableColumn label="介绍" prop="description" min-width="220" align="center" />
    <ElTableColumn v-if="showAllowed" label="允许使用" width="90" align="center">
      <template #default="scope">
        <ElTag :type="allowedTools?.includes(scope.row.name) ? 'success' : 'info'">
          {{ allowedTools?.includes(scope.row.name) ? '是' : '否' }}
        </ElTag>
      </template>
    </ElTableColumn>
  </ElTable>
</template>
