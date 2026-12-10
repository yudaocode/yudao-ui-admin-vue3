<script setup lang="ts">
import type { AiMcpRespVO } from '@/api/ai1/mcp'

import { DICT_TYPE } from '@/utils/dict'
import { AiMcpTransportOptions } from '@/views/ai1/utils/constants'
import { formatMcpDisplayUrl } from '@/views/ai1/utils/format'

import McpToolTable from './tool-table.vue'

/** MCP 只读预览：数据由调用方按各自权限的接口获取（个人 get-my、控制台 get） */
defineOptions({ name: 'AiMcpPreview' })

const props = withDefaults(
  defineProps<{
    getMcp: (id: number) => Promise<AiMcpRespVO> // 获取 MCP 详情的接口
    emptyText?: string // 没有已发现工具时的提示
  }>(),
  {
    emptyText: '暂无已发现的工具'
  }
)

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<AiMcpRespVO>()

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  loading.value = true
  detailData.value = undefined
  try {
    detailData.value = await props.getMcp(id)
  } finally {
    loading.value = false
  }
}
defineExpose({ open })
</script>

<template>
  <!-- 只读预览弹窗：仅摘要与工具，不含请求头、配置，也不触发连接测试 -->
  <Dialog title="MCP 预览" v-model="dialogVisible" width="720px">
    <div v-loading="loading" class="min-h-120px">
      <template v-if="detailData">
        <el-descriptions :column="2" :label-width="100" border>
          <el-descriptions-item label="MCP 名称">{{ detailData.name }}</el-descriptions-item>
          <el-descriptions-item label="传输方式">
            {{
              AiMcpTransportOptions.find((item) => item.value === detailData?.transport)?.label ||
              detailData.transport
            }}
          </el-descriptions-item>
          <el-descriptions-item label="服务地址">
            {{ formatMcpDisplayUrl(detailData) }}
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
          </el-descriptions-item>
          <el-descriptions-item label="描述" :span="2">
            {{ detailData.description || '-' }}
          </el-descriptions-item>
        </el-descriptions>
        <el-divider content-position="left">
          工具列表（允许 {{ detailData.allowedTools?.length ?? 0 }} / 已发现
          {{ detailData.snapshotTools?.length ?? 0 }}）
        </el-divider>
        <McpToolTable
          :tools="detailData.snapshotTools"
          :allowed-tools="detailData.allowedTools"
          show-allowed
          :empty-text="emptyText"
        />
      </template>
    </div>
    <template #footer>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
