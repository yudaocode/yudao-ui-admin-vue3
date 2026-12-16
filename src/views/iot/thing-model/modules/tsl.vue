<script setup lang="ts">
import type { IotProductRespVO } from '@/api/iot/product/product'

import { getThingModelTSLByProductId } from '@/api/iot/thing-model'
import { CodeEditor, MODE } from '@/components/code-editor'
import { JsonViewer } from '@/components/json-viewer'
import { IOT_PROVIDE_KEY } from '@/views/iot/utils'

defineOptions({ name: 'ThingModelTSL' })

const dialogVisible = ref(false)
const dialogTitle = ref('物模型 TSL')
const product = inject<Ref<IotProductRespVO>>(IOT_PROVIDE_KEY.PRODUCT) // 注入产品信息
const viewMode = ref('code') // 查看模式：code 代码视图；editor 编辑器视图
const thingModelTSL = ref<any>({})
const tslString = ref('{}') // 编辑器视图的 JSON 文本
const tslError = ref('') // 编辑器视图的 JSON 校验错误

/** 打开弹窗 */
function open() {
  dialogVisible.value = true
}

/** 加载物模型 TSL */
async function getTsl() {
  thingModelTSL.value = await getThingModelTSLByProductId(product?.value?.id || 0)
  tslString.value = JSON.stringify(thingModelTSL.value, null, 2)
}

/** 编辑器内容变化：JSON 合法时同步到代码视图；输入中途不合法时保留文本，代码视图仍展示最近一次合法的内容 */
function handleTslChange(text: string) {
  try {
    thingModelTSL.value = JSON.parse(text)
  } catch {
    // 错误由编辑器的校验结果展示
  }
}

/** 初始化 */
onMounted(getTsl)

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle">
    <!-- 代码视图：只读的 JSON 树 -->
    <template v-if="viewMode === 'code'">
      <el-alert
        v-if="tslError"
        type="warning"
        show-icon
        :closable="false"
        class="mb-8px"
        title="编辑器视图的内容不是合法的 JSON，这里展示最近一次合法的内容"
      />
      <div class="h-600px overflow-auto">
        <JsonViewer :value="thingModelTSL" copyable expanded />
      </div>
    </template>
    <!-- 编辑器视图：可编辑 -->
    <template v-else>
      <div class="h-600px">
        <CodeEditor
          v-model:value="tslString"
          :mode="MODE.JSON"
          bordered
          @change="handleTslChange"
          @validate="tslError = $event.valid ? '' : $event.message!"
        />
      </div>
      <div v-if="tslError" class="mt-4px text-12px text-[var(--el-color-danger)]">
        JSON 格式错误：{{ tslError }}
      </div>
    </template>
    <template #footer>
      <el-radio-group v-model="viewMode" size="small">
        <el-radio-button label="code">代码视图</el-radio-button>
        <el-radio-button label="editor">编辑器视图</el-radio-button>
      </el-radio-group>
    </template>
  </Dialog>
</template>
