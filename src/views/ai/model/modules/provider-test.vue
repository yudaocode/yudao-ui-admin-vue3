<!-- AI 模型供应商连通测试结果弹窗 -->
<script setup lang="ts">
import type { AiModelProviderConnectRespVO } from '@/api/ai/model/provider'

import { testModelProvider } from '@/api/ai/model/provider'
import { DICT_TYPE } from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'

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
        <ElAlert
          :type="result.connectable ? 'success' : 'error'"
          :title="result.connectable ? '连接成功' : '连接失败'"
          :closable="false"
          show-icon
        />
        <!-- 测试明细 -->
        <ElDescriptions :column="2" :label-width="100" border class="mt-12px">
          <ElDescriptionsItem label="模型供应商">{{ providerName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="耗时">
            {{ formatMsDuration(result.elapsedMs) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="HTTP 状态码">
            {{ result.httpCode === 0 ? '0（网络异常，未收到响应）' : result.httpCode }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="是否连通">
            <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="result.connectable" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="测试过程" :span="2">
            <span class="whitespace-pre-wrap break-all">{{ result.message }}</span>
          </ElDescriptionsItem>
        </ElDescriptions>
      </template>
    </div>
    <template #footer>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
