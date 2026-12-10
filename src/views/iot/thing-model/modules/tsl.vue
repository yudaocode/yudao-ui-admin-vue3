<script setup lang="ts">
import type { IotProductRespVO } from '@/api/iot/product/product'

import hljs from 'highlight.js' // 导入代码高亮文件
import 'highlight.js/styles/github.css' // 导入代码高亮样式
import json from 'highlight.js/lib/languages/json'

import { getThingModelTSLByProductId } from '@/api/iot/thing-model'
import { IOT_PROVIDE_KEY } from '@/views/iot/utils/constants'

defineOptions({ name: 'ThingModelTSL' })

const dialogVisible = ref(false)
const dialogTitle = ref('物模型 TSL')
const product = inject<Ref<IotProductRespVO>>(IOT_PROVIDE_KEY.PRODUCT) // 注入产品信息
const viewMode = ref('code') // 查看模式：code 代码视图；editor 编辑器视图
const thingModelTSL = ref({})

/** 打开弹窗 */
function open() {
  dialogVisible.value = true
}

/** 加载物模型 TSL */
async function getTsl() {
  thingModelTSL.value = await getThingModelTSLByProductId(product?.value?.id || 0)
}

/** 初始化 */
onMounted(async () => {
  // 注册代码高亮的各种语言
  hljs.registerLanguage('json', json)
  await getTsl()
})

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle">
    <JsonEditor
      v-model="thingModelTSL"
      :mode="viewMode === 'editor' ? 'code' : 'view'"
      height="600px"
    />
    <template #footer>
      <el-radio-group v-model="viewMode" size="small">
        <el-radio-button label="code">代码视图</el-radio-button>
        <el-radio-button label="editor">编辑器视图</el-radio-button>
      </el-radio-group>
    </template>
  </Dialog>
</template>
