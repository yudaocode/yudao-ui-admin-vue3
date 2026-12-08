<!-- AI 工作流：人工确认节点配置。运行到本节点前挂起，在运行详情中填写表单后继续 -->
<template>
  <el-form label-position="top" size="default">
    <el-form-item label="确认提示" required>
      <el-input
        v-model="config.message"
        type="textarea"
        :rows="4"
        placeholder="例如：请审核文案：{{llm_1.text}}"
      />
    </el-form-item>

    <div class="mb-8px text-13px">表单字段（确认人填写，作为节点输出）</div>
    <div
      v-for="(field, index) in config.fields"
      :key="index"
      class="mb-8px border border-solid border-[var(--el-border-color-lighter)] rounded-4px p-8px"
    >
      <div class="flex items-center gap-8px">
        <el-input v-model="field.name" class="w-110px!" placeholder="字段名" />
        <el-input v-model="field.label" placeholder="显示名称" />
        <el-button link type="danger" @click="config.fields.splice(index, 1)">
          <Icon icon="ep:delete" />
        </el-button>
      </div>
      <div class="mt-8px flex items-center gap-8px">
        <el-select v-model="field.type" class="w-110px!">
          <el-option
            v-for="item in WORKFLOW_CONFIRM_FIELD_TYPES"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
        <el-checkbox v-model="field.required">必填</el-checkbox>
      </div>
      <el-select
        v-if="field.type === 'select'"
        v-model="field.options"
        class="mt-8px w-full"
        multiple
        filterable
        allow-create
        default-first-option
        :reserve-keyword="false"
        placeholder="输入选项后回车"
      />
    </div>
    <el-button plain :disabled="(config.fields || []).length >= 20" @click="handleAddField">
      添加字段
    </el-button>

    <el-form-item class="mt-12px" label="超时（小时）">
      <el-input-number
        v-model="config.timeoutHours"
        class="!w-full"
        :min="1"
        :max="720"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
        placeholder="默认 72"
      />
      <div class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]">
        超时未确认时运行失败；等待期间可以停止运行
      </div>
    </el-form-item>
    <div class="mb-8px text-12px leading-18px text-[var(--el-text-color-secondary)]">
      有「工作流确认」权限的用户都可以确认，第一个有效提交生效；不能放在并行分支中，可以放进循环
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：各字段，以及 <code v-pre>{{ 节点编号.confirmUserId }}</code
      >、<code v-pre>{{ 节点编号.confirmTime }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>

<script setup lang="ts">
import { WORKFLOW_CONFIRM_FIELD_TYPES } from '../../../utils/node'
import NodeReferenceTags from './node-reference-tags.vue'

/** AI 工作流：人工确认节点配置 */
defineOptions({ name: 'AiWorkflowConfirmNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const handleAddField = () => {
  if (!Array.isArray(config.value.fields)) {
    config.value.fields = []
  }
  config.value.fields.push({ name: '', label: '', type: 'text', required: false })
}

/** 点击变量：追加到确认提示 */
const handleInsert = (reference: string) => {
  config.value.message = (config.value.message || '') + reference
}
</script>
