<script lang="ts" setup>
defineOptions({ name: 'ReceiveTask' })
const props = defineProps({
  id: String,
  type: String
})

const message = useMessage()

const bindMessageId = ref('')
const newMessageForm = ref<any>({})
const messageMap = ref<any>({})
const messageModelVisible = ref(false)
const bpmnElement = ref<any>()
const bpmnMessageRefsMap = ref<any>()
const bpmnRootElements = ref<any>()

/** 获取全局 BPMN 设计器实例 */
function bpmnInstances() {
  return (window as any).bpmnInstances
}

/** 加载绑定的消息 */
function getBindMessage() {
  bpmnElement.value = bpmnInstances().bpmnElement
  bindMessageId.value = bpmnElement.value.businessObject?.messageRef?.id || '-1'
}

/** 打开新建消息弹窗 */
function openMessageModel() {
  messageModelVisible.value = true
  newMessageForm.value = {}
}

/** 创建消息 */
function createNewMessage() {
  if (messageMap.value[newMessageForm.value.id]) {
    message.error('该消息已存在，请修改id后重新保存')
    return
  }
  const newMessage = bpmnInstances().moddle.create('bpmn:Message', newMessageForm.value)
  bpmnRootElements.value.push(newMessage)
  messageMap.value[newMessageForm.value.id] = newMessageForm.value.name
  bpmnMessageRefsMap.value[newMessageForm.value.id] = newMessage
  messageModelVisible.value = false
}

/** 更新任务绑定的消息 */
function updateTaskMessage(messageId) {
  if (messageId === '-1') {
    bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
      messageRef: null
    })
  } else {
    bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
      messageRef: bpmnMessageRefsMap.value[messageId]
    })
  }
}

watch(
  () => props.id,
  () => {
    // bpmnElement.value = bpmnInstances().bpmnElement
    nextTick(() => {
      getBindMessage()
    })
  },
  { immediate: true }
)

/** 初始化 */
onMounted(() => {
  bpmnMessageRefsMap.value = Object.create(null)
  bpmnRootElements.value = bpmnInstances().modeler.getDefinitions().rootElements
  bpmnRootElements.value
    .filter((el) => el.$type === 'bpmn:Message')
    .forEach((m) => {
      bpmnMessageRefsMap.value[m.id] = m
      messageMap.value[m.id] = m.name
    })
  messageMap.value['-1'] = '无'
})

/** 卸载 */
onBeforeUnmount(() => {
  bpmnElement.value = null
})
</script>

<template>
  <div style="margin-top: 16px">
    <ElFormItem label="消息实例">
      <div
        style="
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: nowrap;
        "
      >
        <ElSelect v-model="bindMessageId" @change="updateTaskMessage">
          <ElOption
            v-for="key in Object.keys(messageMap)"
            :value="key"
            :label="messageMap[key]"
            :key="key"
          />
        </ElSelect>
        <ElButton type="primary" style="margin-left: 8px" @click="openMessageModel">
          <Icon icon="ep:plus" class="mr-1px" />
        </ElButton>
      </div>
    </ElFormItem>
    <ElDialog
      v-model="messageModelVisible"
      :close-on-click-modal="false"
      title="创建新消息"
      width="400px"
      append-to-body
      destroy-on-close
    >
      <ElForm :model="newMessageForm" size="small" label-width="90px">
        <ElFormItem label="消息ID">
          <ElInput v-model="newMessageForm.id" clearable />
        </ElFormItem>
        <ElFormItem label="消息名称">
          <ElInput v-model="newMessageForm.name" clearable />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton size="small" type="primary" @click="createNewMessage">确 认</ElButton>
      </template>
    </ElDialog>
  </div>
</template>
