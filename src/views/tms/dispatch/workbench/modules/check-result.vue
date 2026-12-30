<!-- 派车校验结果：禁派原因和需要确认的提醒 -->
<script lang="ts" setup>
import type { TmsDispatchCheckRespVO } from '@/api/tms/dispatch/workbench'

defineOptions({ name: 'TmsDispatchCheckResult' })
defineProps<{ result: TmsDispatchCheckRespVO }>()
</script>

<template>
  <div>
    <ElAlert
      v-if="result.errors.length"
      :closable="false"
      class="!mb-8px"
      show-icon
      title="以下问题禁止派车，请先处理"
      type="error"
    >
      <div v-for="item in result.errors" :key="item">{{ item }}</div>
    </ElAlert>
    <ElAlert
      v-if="result.warnings.length"
      :closable="false"
      class="!mb-8px"
      show-icon
      title="以下提醒确认后可以继续派车"
      type="warning"
    >
      <div v-for="item in result.warnings" :key="item">{{ item }}</div>
    </ElAlert>
    <ElAlert
      v-if="!result.errors.length && !result.warnings.length"
      :closable="false"
      show-icon
      title="载重、证照、经停站校验全部通过"
      type="success"
    />
  </div>
</template>
