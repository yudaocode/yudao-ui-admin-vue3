<!-- AI Agent 智能创建：根据一段描述生成草稿，成功后交由 Agent 编排台检查、保存 -->
<script setup lang="ts">
import type { AiAgentDraftRespVO } from '@/api/ai/agent'
import type { AiModelRespVO } from '@/api/ai/model'
import type { FormInstance } from 'element-plus'

import { generateAgentDraft } from '@/api/ai/agent'
import { ModelSelect } from '@/views/ai/model/components'
import { AiModelTypeEnum } from '@/utils/constants'

defineOptions({ name: 'AiAgentDraftForm' })
const emit = defineEmits<{ success: [draft: AiAgentDraftRespVO] }>()

const dialogVisible = ref(false)
const formLoading = ref(false) // 表单的加载中：生成草稿时按钮 loading、输入禁用
const formData = reactive({
  description: '',
  modelId: undefined as number | undefined // 生成模型：重置时保留上次的选择
})
const formRules = reactive({
  description: [{ required: true, whitespace: true, message: '描述不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
let controller: AbortController | undefined // 进行中请求的取消控制器

/** 打开弹窗 */
function open() {
  dialogVisible.value = true
  resetForm()
}

/** 默认选中第一个对话模型（即服务端的默认对话模型） */
function handleModelsLoaded(list: AiModelRespVO[]) {
  if (!formData.modelId && list.length) {
    formData.modelId = list[0].id
  }
}

/** 提交表单：生成草稿，整份返回后一次交出；失败由请求封装提示，描述保持不变，可直接重试 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  const current = new AbortController()
  controller = current
  formLoading.value = true
  try {
    const draft = await generateAgentDraft(
      {
        description: formData.description.trim(),
        modelId: formData.modelId
      },
      current.signal
    )
    // 期间已关闭或重新打开弹窗：丢弃旧结果
    if (!current.signal.aborted) {
      dialogVisible.value = false
      // 发送操作成功的事件
      emit('success', draft)
    }
  } finally {
    if (controller === current) {
      controller = undefined
      formLoading.value = false
    }
  }
}

/** 取消等待中的草稿请求 */
function abort() {
  if (!controller) {
    return
  }
  controller.abort()
  controller = undefined
  formLoading.value = false
}

/** 重置表单：丢弃旧请求，清空描述和校验；生成模型保留上次的选择 */
function resetForm() {
  abort()
  formData.description = ''
  formRef.value?.clearValidate()
}

/** 卸载 */
onBeforeUnmount(abort)

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="智能创建" v-model="dialogVisible" width="600px" @close="abort">
    <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="90px">
      <ElFormItem label="描述" prop="description">
        <ElInput
          v-model="formData.description"
          type="textarea"
          :rows="5"
          maxlength="500"
          show-word-limit
          :disabled="formLoading"
          placeholder="描述这个 Agent 的用途、风格和擅长的领域（1–500 字）"
        />
      </ElFormItem>
      <ElFormItem label="生成模型" prop="modelId">
        <ModelSelect
          v-model="formData.modelId"
          :type="AiModelTypeEnum.CHAT"
          :disabled="formLoading"
          placeholder="默认对话模型"
          class="!w-1/1"
          @loaded="handleModelsLoaded"
        />
      </ElFormItem>
      <div class="pl-90px text-12px text-[var(--el-text-color-secondary)]">
        只生成名称、描述、欢迎语、预设问题和系统指令；生成后在编排台中检查，点击「保存」才会保存。
      </div>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :loading="formLoading" @click="submitForm">生成草稿</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
