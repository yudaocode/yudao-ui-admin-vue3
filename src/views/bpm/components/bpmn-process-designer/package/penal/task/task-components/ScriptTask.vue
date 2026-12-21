<script lang="ts" setup>
defineOptions({ name: 'ScriptTask' })
const props = defineProps({
  id: String,
  type: String
})
const defaultTaskForm = ref({
  scriptFormat: '',
  script: '',
  resource: '',
  resultVariable: ''
})
const scriptTaskForm = ref<any>({})
const bpmnElement = ref()

/** 获取全局 BPMN 设计器实例 */
function bpmnInstances() {
  return (window as any)?.bpmnInstances
}

/** 加载脚本任务配置 */
function resetTaskForm() {
  for (let key in defaultTaskForm.value) {
    let value = bpmnElement.value?.businessObject[key] || defaultTaskForm.value[key]
    scriptTaskForm.value[key] = value
  }
  scriptTaskForm.value.scriptType = scriptTaskForm.value.script ? 'inline' : 'external'
}

/** 更新脚本任务属性 */
function updateElementTask() {
  let taskAttr = Object.create(null)
  taskAttr.scriptFormat = scriptTaskForm.value.scriptFormat || null
  taskAttr.resultVariable = scriptTaskForm.value.resultVariable || null
  if (scriptTaskForm.value.scriptType === 'inline') {
    taskAttr.script = scriptTaskForm.value.script || null
    taskAttr.resource = null
  } else {
    taskAttr.resource = scriptTaskForm.value.resource || null
    taskAttr.script = null
  }
  bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), taskAttr)
}

watch(
  () => props.id,
  () => {
    bpmnElement.value = bpmnInstances().bpmnElement
    nextTick(() => {
      resetTaskForm()
    })
  },
  { immediate: true }
)

/** 卸载 */
onBeforeUnmount(() => {
  bpmnElement.value = null
})
</script>

<template>
  <div style="margin-top: 16px">
    <ElFormItem label="脚本格式">
      <ElInput
        v-model="scriptTaskForm.scriptFormat"
        clearable
        @input="updateElementTask()"
        @change="updateElementTask()"
      />
    </ElFormItem>
    <ElFormItem label="脚本类型">
      <ElSelect v-model="scriptTaskForm.scriptType">
        <ElOption label="内联脚本" value="inline" />
        <ElOption label="外部资源" value="external" />
      </ElSelect>
    </ElFormItem>
    <ElFormItem label="脚本" v-show="scriptTaskForm.scriptType === 'inline'">
      <ElInput
        v-model="scriptTaskForm.script"
        type="textarea"
        resize="vertical"
        :autosize="{ minRows: 2, maxRows: 4 }"
        clearable
        @input="updateElementTask()"
        @change="updateElementTask()"
      />
    </ElFormItem>
    <ElFormItem label="资源地址" v-show="scriptTaskForm.scriptType === 'external'">
      <ElInput
        v-model="scriptTaskForm.resource"
        clearable
        @input="updateElementTask()"
        @change="updateElementTask()"
      />
    </ElFormItem>
    <ElFormItem label="结果变量">
      <ElInput
        v-model="scriptTaskForm.resultVariable"
        clearable
        @input="updateElementTask()"
        @change="updateElementTask()"
      />
    </ElFormItem>
  </div>
</template>
