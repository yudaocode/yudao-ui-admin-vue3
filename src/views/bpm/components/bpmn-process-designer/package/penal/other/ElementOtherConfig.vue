<script lang="ts" setup>
defineOptions({ name: 'ElementOtherConfig' })
const props = defineProps({
  id: String
})
const documentation = ref('')
const bpmnElement = ref()

/** 获取全局 BPMN 设计器实例 */
function bpmnInstances() {
  return (window as any).bpmnInstances
}

/** 更新元素文档说明 */
function updateDocumentation() {
  ;(bpmnElement.value && bpmnElement.value.id === props.id) ||
    (bpmnElement.value = bpmnInstances().elementRegistry.get(props.id))
  const documentations = bpmnInstances().bpmnFactory.create('bpmn:Documentation', {
    text: documentation.value
  })
  bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
    documentation: [documentations]
  })
}

watch(
  () => props.id,
  (id) => {
    if (id && id.length) {
      nextTick(() => {
        const documentations = bpmnInstances().bpmnElement.businessObject?.documentation
        documentation.value = documentations && documentations.length ? documentations[0].text : ''
      })
    } else {
      documentation.value = ''
    }
  },
  { immediate: true }
)

/** 卸载 */
onBeforeUnmount(() => {
  bpmnElement.value = null
})
</script>

<template>
  <div class="panel-tab__content">
    <div class="element-property input-property">
      <div class="element-property__label">元素文档：</div>
      <div class="element-property__value">
        <el-input
          type="textarea"
          v-model="documentation"
          resize="vertical"
          :autosize="{ minRows: 2, maxRows: 4 }"
          @input="updateDocumentation"
          @blur="updateDocumentation"
        />
      </div>
    </div>
  </div>
</template>
