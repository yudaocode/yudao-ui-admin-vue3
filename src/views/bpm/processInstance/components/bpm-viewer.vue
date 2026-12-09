<script lang="ts" setup>
import { onMounted } from 'vue'

import { MyProcessViewer } from '@/components/bpmnProcessDesigner/package'
import { propTypes } from '@/utils/propTypes'

defineOptions({ name: 'BpmProcessInstanceBpmnViewer' })

const props = defineProps({
  loading: propTypes.bool.def(false), // 是否加载中
  bpmnXml: propTypes.string.def(''), // BPMN XML
  modelView: propTypes.object
})

const view = ref({
  bpmnXml: ''
}) // BPMN 流程图数据

/** 监听流程模型视图 */
watch(
  () => props.modelView,
  async (newModelView) => {
    if (newModelView) {
      //@ts-ignore
      view.value = {
        ...newModelView,
        bpmnXml: newModelView.bpmnXml || ''
      }
    }
  }
)

/** 监听 bpmnXml */
watch(
  () => props.bpmnXml,
  (value) => {
    view.value.bpmnXml = value || ''
  }
)

/** 初始同步 props 到 view */
function syncView() {
  if (props.modelView) {
    //@ts-ignore
    view.value = props.modelView
  }
  if (props.bpmnXml) {
    view.value.bpmnXml = props.bpmnXml
  }
}

/** 初始化 */
onMounted(syncView)
</script>

<template>
  <el-card v-loading="loading" class="box-card">
    <MyProcessViewer key="designer" :xml="view.bpmnXml || ''" :view="view" class="process-viewer" />
  </el-card>
</template>

<style lang="scss" scoped>
.box-card {
  display: flex;
  width: 100%;
  height: 100%;
  margin-bottom: 0;
  flex-direction: column;

  :deep(.el-card__body) {
    display: flex;
    min-height: 0;
    padding: 0;
    flex: 1;
    flex-direction: column;
  }

  :deep(.process-viewer) {
    width: 100%;
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
}
</style>
