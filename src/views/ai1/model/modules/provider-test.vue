<script setup lang="ts">
import type { AiModelProviderConnectRespVO } from '@/api/ai1/model/provider'

import { testModelProvider } from '@/api/ai1/model/provider'
import { DICT_TYPE } from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'

/** AI 模型供应商连通测试结果弹窗 */
defineOptions({ name: 'AiModelProviderTestForm' })

const dialogVisible = ref(false)
const loading = ref(false) // 测试的加载中
const providerName = ref('')
const result = ref<AiModelProviderConnectRespVO>()

/** 打开弹窗并测试连通性 */
async function open(id: number, name: string) {
  dialogVisible.value = true
  providerName.value = name
  result.value = undefined
  loading.value = true
  try {
    result.value = await testModelProvider(id)
  } finally {
    loading.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="连通测试结果" v-model="dialogVisible" width="560px">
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
          <el-descriptions-item label="模型供应商">{{ providerName }}</el-descriptions-item>
          <el-descriptions-item label="耗时">
            {{ formatMsDuration(result.elapsedMs) }}
          </el-descriptions-item>
          <el-descriptions-item label="HTTP 状态码">
            {{ result.httpCode === 0 ? '0（网络异常，未收到响应）' : result.httpCode }}
          </el-descriptions-item>
          <el-descriptions-item label="是否连通">
            <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="result.connectable" />
          </el-descriptions-item>
          <el-descriptions-item label="测试过程" :span="2">
            <span class="whitespace-pre-wrap break-all">{{ result.message }}</span>
          </el-descriptions-item>
        </el-descriptions>
      </template>
    </div>
    <template #footer>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
