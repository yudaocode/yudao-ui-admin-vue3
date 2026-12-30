<script setup lang="ts">
import type { SimpleFlowNode } from './consts'
import { useWatchNode } from './node'
import SimpleProcessModel from './simple-process-model.vue'

defineOptions({
  name: 'SimpleProcessViewer'
})

const props = defineProps({
  flowNode: {
    type: Object as () => SimpleFlowNode,
    required: true
  },
  tasks: {
    type: Array,
    default: () => [] as any[]
  }, // 流程任务
  // 流程实例
  processInstance: {
    type: Object,
    default: () => undefined
  }
})
const approveTasks = ref<any[]>(props.tasks)
const currentProcessInstance = ref(props.processInstance)
const simpleModel = useWatchNode(props)
watch(
  () => props.tasks,
  (newValue) => {
    approveTasks.value = newValue
  }
)
watch(
  () => props.processInstance,
  (newValue) => {
    currentProcessInstance.value = newValue
  }
)

provide('tasks', approveTasks)
provide('processInstance', currentProcessInstance)
</script>

<template>
  <SimpleProcessModel :flow-node="simpleModel" :readonly="true" />
</template>
