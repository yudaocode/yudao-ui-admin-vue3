<!-- AI 工作流：HTTP 请求节点配置 -->
<template>
  <el-form label-position="top" size="default">
    <el-alert
      v-if="!scriptPermitted"
      class="mb-12px"
      type="warning"
      title="没有 HTTP 请求、JS 代码节点的权限（ai1:workflow:script），含此节点的工作流不能保存、运行"
      :closable="false"
      show-icon
    />
    <el-form-item label="请求地址" required>
      <div class="w-full flex gap-8px">
        <el-select v-model="config.method" class="w-110px! shrink-0">
          <el-option v-for="method in WORKFLOW_HTTP_METHODS" :key="method" :value="method" />
        </el-select>
        <el-input
          v-model="config.url"
          placeholder="https://api.example.com/path"
          @focus="focusTarget = { field: 'url' }"
        />
      </div>
      <div class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]">
        协议、主机必须直接填写，路径可引用变量；本机、内网等非公网地址会被拒绝；不跟随重定向
      </div>
    </el-form-item>

    <el-form-item label="查询参数">
      <NameValueList v-model="config.params" field="params" @focus="handleFocus" />
    </el-form-item>
    <el-form-item label="请求头">
      <NameValueList v-model="config.headers" field="headers" @focus="handleFocus" />
      <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
        不支持 Authorization、Cookie 及名称含 token、secret、key、password 的请求头
      </div>
    </el-form-item>

    <el-form-item label="请求体">
      <el-radio-group v-model="config.bodyType" :disabled="config.method === 'GET'">
        <el-radio-button
          v-for="item in WORKFLOW_HTTP_BODY_TYPES"
          :key="item.value"
          :value="item.value"
        >
          {{ item.label }}
        </el-radio-button>
      </el-radio-group>
    </el-form-item>
    <el-form-item v-if="config.bodyType === 'json' || config.bodyType === 'text'">
      <el-input
        v-model="config.body"
        type="textarea"
        :rows="6"
        :placeholder="
          config.bodyType === 'json' ? '例如：{&quot;q&quot;: {{start.query}}}' : '文本内容'
        "
        @focus="focusTarget = { field: 'body' }"
      />
      <div
        v-if="config.bodyType === 'json'"
        class="mt-4px text-12px text-[var(--el-text-color-secondary)]"
      >
        引用按 JSON 值替换（字符串自动加引号、转义），不要再加引号
      </div>
    </el-form-item>
    <el-form-item v-if="config.bodyType === 'form'">
      <NameValueList v-model="config.form" field="form" @focus="handleFocus" />
    </el-form-item>

    <div class="flex gap-8px">
      <el-form-item label="超时（秒）" class="flex-1">
        <el-input-number
          v-model="config.timeoutSeconds"
          class="!w-full"
          :min="1"
          :max="30"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="默认 10"
        />
      </el-form-item>
      <el-form-item label="失败重试次数" class="flex-1">
        <el-input-number
          v-model="config.maxRetries"
          class="!w-full"
          :min="0"
          :max="2"
          :precision="0"
          :value-on-clear="null"
          :disabled="config.method !== 'GET'"
          controls-position="right"
          placeholder="仅 GET"
        />
      </el-form-item>
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.statusCode }}</code
      >、<code v-pre>{{ 节点编号.contentType }}</code
      >、<code v-pre>{{ 节点编号.body }}</code
      >（JSON 响应为对象，可继续取字段）；响应体不超过 1 MB，非 2xx 也作为输出
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>

<script setup lang="ts">
import { checkPermi } from '@/utils/permission'
import {
  WORKFLOW_HTTP_BODY_TYPES,
  WORKFLOW_HTTP_METHODS,
  type WorkflowNameValue
} from './constants'
import NameValueList from './NameValueList.vue'
import NodeReferenceTags from './NodeReferenceTags.vue'

/** AI 工作流：HTTP 请求节点配置 */
defineOptions({ name: 'AiWorkflowHttpNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const scriptPermitted = computed(() => checkPermi(['ai1:workflow:script'])) // 是否有脚本节点权限：没有时后端拒绝保存、运行

/** 最近聚焦的输入框：地址、请求体，或某个列表项的值 */
const focusTarget = ref<{ field: string; index?: number }>({ field: 'url' })
const handleFocus = (field: string, index: number) => (focusTarget.value = { field, index })

/** 点击变量：追加到最近聚焦的输入框 */
const handleInsert = (reference: string) => {
  const { field, index } = focusTarget.value
  if (index === undefined) {
    config.value[field] = (config.value[field] || '') + reference
    return
  }
  const item: WorkflowNameValue | undefined = config.value[field]?.[index]
  if (item) {
    item.value = (item.value || '') + reference
  }
}

/** GET 不带请求体、只有 GET 可以重试：切换方法时清理不适用的配置 */
watch(
  () => config.value.method,
  (method) => {
    if (method === 'GET') {
      config.value.bodyType = 'none'
    } else {
      config.value.maxRetries = undefined
    }
  }
)
</script>
