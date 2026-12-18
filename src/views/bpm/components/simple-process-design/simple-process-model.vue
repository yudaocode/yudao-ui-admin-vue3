<script setup lang="ts">
import { ZoomOut, ZoomIn, ScaleToOriginal } from '@element-plus/icons-vue'

import { BpmNodeTypeEnum } from '@/utils/constants'
import { isString } from '@/utils'
import download from '@/utils/download'

import ProcessNodeTree from './process-node-tree.vue'
import { SimpleFlowNode, NODE_DEFAULT_TEXT } from './consts'
import { useWatchNode } from './node'

defineOptions({
  name: 'SimpleProcessModel'
})

const props = withDefaults(
  defineProps<{
    flowNode: SimpleFlowNode
    readonly?: boolean
  }>(),
  {
    readonly: true
  }
)

const emits = defineEmits<{
  save: [node: SimpleFlowNode | undefined]
}>()

const processNodeTree = useWatchNode(props)

provide('readonly', props.readonly)

// TODO 可优化：拖拽有点卡顿
/** 拖拽、放大缩小等操作 */
let scaleValue = ref(100)
const MAX_SCALE_VALUE = 200
const MIN_SCALE_VALUE = 50
const isDragging = ref(false)
const startX = ref(0)
const startY = ref(0)
const currentX = ref(0)
const currentY = ref(0)
const initialX = ref(0)
const initialY = ref(0)

/** 设置拖拽光标 */
function setGrabCursor() {
  document.body.style.cursor = 'grab'
}

/** 重置光标 */
function resetCursor() {
  document.body.style.cursor = 'default'
}

/** 开始拖拽画布 */
function startDrag(e: MouseEvent) {
  isDragging.value = true
  startX.value = e.clientX - currentX.value
  startY.value = e.clientY - currentY.value
  setGrabCursor() // 设置小手光标
}

/** 拖拽画布 */
function onDrag(e: MouseEvent) {
  if (!isDragging.value) {
    return
  }
  e.preventDefault() // 禁用文本选择

  // 使用 requestAnimationFrame 优化性能
  requestAnimationFrame(() => {
    currentX.value = e.clientX - startX.value
    currentY.value = e.clientY - startY.value
  })
}

/** 结束拖拽画布 */
function stopDrag() {
  isDragging.value = false
  resetCursor() // 重置光标
}

/** 放大画布 */
function zoomIn() {
  if (scaleValue.value == MAX_SCALE_VALUE) {
    return
  }
  scaleValue.value += 10
}

/** 缩小画布 */
function zoomOut() {
  if (scaleValue.value == MIN_SCALE_VALUE) {
    return
  }
  scaleValue.value -= 10
}

/** 重置画布缩放 */
function processReZoom() {
  scaleValue.value = 100
}

/** 重置画布位置 */
function resetPosition() {
  currentX.value = initialX.value
  currentY.value = initialY.value
}

const errorDialogVisible = ref(false) // 校验节点设置
let errorNodes: SimpleFlowNode[] = []

/** 校验节点配置，显示文本为空视为配置不完整 */
function validateNode(node: SimpleFlowNode | undefined, errorNodes: SimpleFlowNode[]) {
  if (node) {
    const { type, showText, conditionNodes } = node
    if (type == BpmNodeTypeEnum.END_EVENT_NODE) {
      return
    }
    if (type == BpmNodeTypeEnum.START_USER_NODE) {
      // 发起人节点暂时不用校验，直接校验孩子节点
      validateNode(node.childNode, errorNodes)
    }

    if (
      type === BpmNodeTypeEnum.USER_TASK_NODE ||
      type === BpmNodeTypeEnum.COPY_TASK_NODE ||
      type === BpmNodeTypeEnum.CONDITION_NODE
    ) {
      if (!showText) {
        errorNodes.push(node)
      }
      validateNode(node.childNode, errorNodes)
    }

    if (
      type == BpmNodeTypeEnum.CONDITION_BRANCH_NODE ||
      type == BpmNodeTypeEnum.PARALLEL_BRANCH_NODE ||
      type == BpmNodeTypeEnum.INCLUSIVE_BRANCH_NODE
    ) {
      // 分支节点
      // 1. 先校验各个分支
      conditionNodes?.forEach((item) => {
        validateNode(item, errorNodes)
      })
      // 2. 校验孩子节点
      validateNode(node.childNode, errorNodes)
    }
  }
}

/** 获取当前流程数据 */
async function getCurrentFlowData() {
  try {
    errorNodes = []
    validateNode(processNodeTree.value, errorNodes)
    if (errorNodes.length > 0) {
      errorDialogVisible.value = true
      return undefined
    }
    return processNodeTree.value
  } catch (error) {
    console.error('获取流程数据失败:', error)
    return undefined
  }
}

/** 导出 JSON */
function exportJson() {
  download.json(new Blob([JSON.stringify(processNodeTree.value)]), 'model.json')
}

const refFile = ref() // 导入 JSON
const importKey = ref(0) // ProcessNodeTree 的 key：导入后自增，强制重新挂载以刷新画布

/** 选择要导入的 JSON 文件 */
function importJson() {
  refFile.value.click()
}

/** 导入本地 JSON 流程 */
function importLocalFile() {
  const file = refFile.value.files[0]
  // 清空 input 的 value，否则再次选择同一个文件时 change 事件不会触发
  refFile.value.value = ''
  if (!file) {
    return
  }
  const reader = new FileReader()
  reader.readAsText(file)
  reader.onload = function () {
    if (isString(this.result)) {
      processNodeTree.value = JSON.parse(this.result)
      // 改变 key，强制 ProcessNodeTree 重新挂载，
      // 规避 watch(() => props.flowNode) 在组件复用场景下同步失效导致画布不刷新的问题
      importKey.value++
      emits('save', processNodeTree.value)
    }
  }
}

/** 在组件初始化时记录初始位置 */
onMounted(() => {
  initialX.value = currentX.value
  initialY.value = currentY.value
})

defineExpose({
  getCurrentFlowData
})
</script>

<template>
  <div class="simple-process-model-container position-relative">
    <div class="position-absolute top-0px right-0px bg-#fff z-index-button-group">
      <el-row type="flex" justify="end">
        <el-button-group key="scale-control" size="default">
          <el-button v-if="!readonly" size="default" @click="exportJson">
            <Icon icon="ep:download" /> 导出
          </el-button>
          <el-button v-if="!readonly" size="default" @click="importJson">
            <Icon icon="ep:upload" />导入
          </el-button>
          <!-- 用于打开本地文件-->
          <input
            v-if="!readonly"
            type="file"
            id="files"
            ref="refFile"
            style="display: none"
            accept=".json"
            @change="importLocalFile"
          />
          <el-button size="default" :icon="ScaleToOriginal" @click="processReZoom()" />
          <el-button size="default" :plain="true" :icon="ZoomOut" @click="zoomOut()" />
          <el-button size="default" class="w-80px"> {{ scaleValue }}% </el-button>
          <el-button size="default" :plain="true" :icon="ZoomIn" @click="zoomIn()" />
          <el-button size="default" @click="resetPosition">重置</el-button>
        </el-button-group>
      </el-row>
    </div>
    <div
      class="simple-process-model"
      :style="`transform: translate(${currentX}px, ${currentY}px) scale(${scaleValue / 100});`"
      @mousedown="startDrag"
      @mousemove="onDrag"
      @mouseup="stopDrag"
      @mouseleave="stopDrag"
      @mouseenter="setGrabCursor"
    >
      <ProcessNodeTree
        v-if="processNodeTree"
        :key="importKey"
        v-model:flow-node="processNodeTree"
      />
    </div>
  </div>
  <Dialog v-model="errorDialogVisible" title="保存失败" width="400" :fullscreen="false">
    <div class="mb-2">以下节点内容不完善，请修改后保存</div>
    <div
      class="mb-3 b-rounded-1 bg-gray-100 p-2 line-height-normal"
      v-for="(item, index) in errorNodes"
      :key="index"
    >
      {{ item.name }} : {{ NODE_DEFAULT_TEXT.get(item.type) }}
    </div>
    <template #footer>
      <el-button type="primary" @click="errorDialogVisible = false">知道了</el-button>
    </template>
  </Dialog>
</template>

<style lang="scss" scoped>
.simple-process-model-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  user-select: none; // 禁用文本选择
}

.simple-process-model {
  position: relative; // 确保相对定位
  min-width: 100%; // 确保宽度为100%
  min-height: 100%; // 确保高度为100%
}

.z-index-button-group {
  z-index: 10;
}
</style>
