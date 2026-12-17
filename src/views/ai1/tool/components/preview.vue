<!-- AI 工具只读预览：市场与控制台共用，数据由调用方按各自权限的接口获取；市场不含脚本代码，不触发试运行 -->
<script setup lang="ts">
import type { AiToolRespVO } from '@/api/ai1/tool'

import { DICT_TYPE } from '@/utils/constants'
import { jsonParseObject } from '@/utils'

defineOptions({ name: 'AiToolPreview' })

const dialogVisible = ref(false)
const tool = ref<AiToolRespVO>() // 预览的工具

/** 格式化 JSON Schema */
function formatSchema(schema?: string) {
  const value = jsonParseObject(schema)
  return value ? JSON.stringify(value, null, 2) : (schema ?? '')
}

/** 打开弹窗 */
function open(data: AiToolRespVO) {
  tool.value = data
  dialogVisible.value = true
}

/** 供父组件打开工具预览弹窗 */
defineExpose({ open })
</script>

<template>
  <!-- 只读预览弹窗：市场不含脚本代码，控制台含脚本代码；不触发试运行 -->
  <Dialog :title="tool?.name || '工具预览'" v-model="dialogVisible" width="720px">
    <el-descriptions v-if="tool" :column="2" :label-width="100" border>
      <el-descriptions-item label="工具标识">{{ tool.code }}</el-descriptions-item>
      <el-descriptions-item label="脚本类型">
        <DictTag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="tool.type" />
      </el-descriptions-item>
      <el-descriptions-item label="分类">{{ tool.category }}</el-descriptions-item>
      <el-descriptions-item label="版本">{{ tool.version }}</el-descriptions-item>
      <el-descriptions-item label="调用前确认">
        {{ tool.needConfirm ? '需确认' : '直接调用' }}
      </el-descriptions-item>
      <el-descriptions-item label="状态">
        <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="tool.status" />
      </el-descriptions-item>
      <el-descriptions-item label="描述" :span="2">
        <span class="whitespace-pre-wrap break-all">{{ tool.description }}</span>
      </el-descriptions-item>
      <el-descriptions-item label="入参 Schema" :span="2">
        <pre
          class="m-0 max-h-200px overflow-auto text-12px leading-18px whitespace-pre-wrap break-all"
          >{{ formatSchema(tool.inputSchema) }}</pre>
      </el-descriptions-item>
      <el-descriptions-item label="出参 Schema" :span="2">
        <pre
          class="m-0 max-h-200px overflow-auto text-12px leading-18px whitespace-pre-wrap break-all"
          >{{ formatSchema(tool.outputSchema) }}</pre>
      </el-descriptions-item>
      <el-descriptions-item v-if="tool.beanName" label="Bean 名称" :span="2">
        {{ tool.beanName }}
      </el-descriptions-item>
      <el-descriptions-item v-if="tool.scriptCode" label="脚本代码" :span="2">
        <pre
          class="m-0 max-h-260px overflow-auto text-12px leading-18px whitespace-pre-wrap break-all"
          >{{ tool.scriptCode }}</pre>
      </el-descriptions-item>
    </el-descriptions>
    <template #footer>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
