<!-- AI 工作流：循环节点配置。体内节点在画布的循环容器内编辑 -->
<template>
  <el-form label-position="top" size="default">
    <el-form-item label="循环模式" required>
      <el-radio-group v-model="config.mode">
        <el-radio-button v-for="item in WORKFLOW_LOOP_MODES" :key="item.value" :value="item.value">
          {{ item.label }}
        </el-radio-button>
      </el-radio-group>
    </el-form-item>
    <el-form-item v-if="config.mode === 'COUNT'" label="循环次数" required>
      <el-input-number
        v-model="config.count"
        class="!w-full"
        :min="1"
        :max="config.maxIterations || 20"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
      />
    </el-form-item>
    <el-form-item v-else label="循环数组" required>
      <el-input
        v-model="config.items"
        placeholder="例如：{{start.list}}，值为数组或 JSON 数组文本"
        @focus="focused = 'items'"
      />
    </el-form-item>
    <el-form-item label="最大轮数">
      <el-input-number
        v-model="config.maxIterations"
        class="!w-full"
        :min="1"
        :max="100"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
        placeholder="默认 20"
      />
      <div class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]">
        数组超过最大轮数时循环失败；体内节点数 × 最大轮数不超过 1000
      </div>
    </el-form-item>

    <div class="mb-8px text-13px">输出（每轮结束时计算，逐轮收集为数组）</div>
    <div
      v-for="(item, index) in config.outputs"
      :key="index"
      class="mb-8px flex items-center gap-8px"
    >
      <el-input v-model="item.name" class="w-100px!" placeholder="名称" />
      <el-input
        v-model="item.value"
        placeholder="例如：{{llm_1.text}}"
        @focus="focused = Number(index)"
      />
      <el-button link type="danger" @click="config.outputs.splice(index, 1)">
        <Icon icon="ep:delete" />
      </el-button>
    </div>
    <el-button plain @click="handleAddOutput">添加输出</el-button>

    <div class="mt-12px text-12px leading-20px text-[var(--el-text-color-secondary)]">
      <div>
        体内引用：<code v-pre>{{ 循环编号.item }}</code
        >（当前元素）、<code v-pre>{{ 循环编号.index }}</code
        >（当前轮次，从 0 开始）
      </div>
      <div>
        循环之后：<code v-pre>{{ 循环编号.输出名称 }}</code
        >（数组）、<code v-pre>{{ 循环编号.count }}</code
        >（实际轮数）
      </div>
      <div>体内只有一个入口，不能并行、不能嵌套循环；可以放人工确认，每轮都会等待确认</div>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>

<script setup lang="ts">
import { WORKFLOW_LOOP_MODES } from '../../../utils/node'
import NodeReferenceTags from './node-reference-tags.vue'

/** AI 工作流：循环节点配置 */
defineOptions({ name: 'AiWorkflowLoopNodeForm' })

defineProps<{
  references: string[] // 可引用变量：循环之前的节点、循环本身（item、index）与循环体内的节点
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const focused = ref<'items' | number>('items') // 最近编辑的输入框：循环数组，或输出的下标

const handleAddOutput = () => {
  if (!Array.isArray(config.value.outputs)) {
    config.value.outputs = []
  }
  config.value.outputs.push({ name: '', value: '' })
  focused.value = config.value.outputs.length - 1
}

/** 点击变量：追加到最近编辑的循环数组或输出值 */
const handleInsert = (reference: string) => {
  if (focused.value === 'items') {
    config.value.items = (config.value.items || '') + reference
    return
  }
  const output = config.value.outputs?.[focused.value]
  if (output) {
    output.value = (output.value || '') + reference
  }
}
</script>
