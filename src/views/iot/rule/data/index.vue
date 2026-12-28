<!-- 数据流转页 -->
<script setup lang="ts">
import RuleIndex from './rule/index.vue'
import SinkIndex from './sink/index.vue'

defineOptions({ name: 'IoTDataRule' })

const activeTab = ref('rule')
</script>

<template>
  <ElTabs v-model="activeTab" type="border-card">
    <ElTabPane label="规则" name="rule">
      <RuleIndex />
    </ElTabPane>
    <ElTabPane label="目的" name="sink" lazy>
      <SinkIndex />
    </ElTabPane>
  </ElTabs>
</template>
