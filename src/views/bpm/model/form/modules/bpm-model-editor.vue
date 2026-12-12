<script lang="ts" setup>
import type { BpmModelRespVO } from '@/api/bpm/model'

import { getForm } from '@/api/bpm/form'
import {
  MyProcessDesigner,
  MyProcessPenal
} from '@/views/bpm/components/bpmn-process-designer/package'
// 自定义元素选中时的弹出菜单（修改 默认任务 为 用户任务）
import CustomContentPadProvider from '@/views/bpm/components/bpmn-process-designer/package/designer/plugins/content-pad'
// 自定义左侧菜单（修改 默认任务 为 用户任务）
import CustomPaletteProvider from '@/views/bpm/components/bpmn-process-designer/package/designer/plugins/palette'
import { BpmModelFormType } from '@/utils/constants'

defineOptions({ name: 'BpmModelEditor' })

defineProps<{
  modelId?: string
  modelKey: string
  modelName: string
  value?: string
}>()
const emit = defineEmits<{ success: [bpmnXml: string]; 'init-finished': [] }>()

const message = useMessage()

const formFields = ref<string[]>([]) // 流程表单的字段，供节点配置使用
const formType = ref(BpmModelFormType.NORMAL) // 表单类型，暂仅限流程表单
provide('formFields', formFields)
provide('formType', formType)
const xmlString = inject('processData') as Ref // 注入的流程数据
const modelData = inject('modelData') as Ref
const modeler = shallowRef()
const controlForm = ref({
  simulation: true,
  labelEditing: false,
  labelVisible: false,
  prefix: 'flowable',
  headerButtonSize: 'mini',
  additionalModel: [CustomContentPadProvider, CustomPaletteProvider]
})
const model = ref<BpmModelRespVO>()

/** 初始化 modeler */
async function initModeler(item: any) {
  // 先初始化模型数据
  model.value = modelData.value
  modeler.value = item
}

/** 保存设计器生成的 BPMN XML */
async function save(bpmnXml: string) {
  try {
    xmlString.value = bpmnXml
    emit('success', bpmnXml)
  } catch (error) {
    console.error('保存失败:', error)
    message.error('保存失败')
  }
}

/** 监听表单 ID 变化，加载表单数据 */
watch(
  () => modelData.value.formId,
  async (newFormId) => {
    if (newFormId && modelData.value.formType === BpmModelFormType.NORMAL) {
      const data = await getForm(newFormId)
      formFields.value = data.fields
    } else {
      formFields.value = []
    }
  },
  { immediate: true }
)

/** 卸载 */
onBeforeUnmount(() => {
  modeler.value = null
  // 清理全局实例
  const w = window as any
  if (w.bpmnInstances) {
    w.bpmnInstances = null
  }
})
</script>

<template>
  <ContentWrap>
    <!-- 流程设计器，负责绘制流程等 -->
    <MyProcessDesigner
      key="designer"
      v-model="xmlString"
      :value="xmlString"
      v-bind="controlForm"
      keyboard
      ref="processDesigner"
      @init-finished="initModeler"
      :additionalModel="controlForm.additionalModel"
      :model="model"
      @save="save"
      :process-id="modelKey"
      :process-name="modelName"
    />
    <!-- 流程属性器，负责编辑每个流程节点的属性 -->
    <MyProcessPenal
      v-if="modeler"
      key="penal"
      :bpmnModeler="modeler"
      :prefix="controlForm.prefix"
      class="process-panel"
      :model="model"
    />
  </ContentWrap>
</template>

<style lang="scss">
.process-panel__container {
  position: absolute;
  top: 172px;
  right: 70px;
}
</style>
