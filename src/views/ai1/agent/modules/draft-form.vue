<!-- AI Agent 智能创建：根据一段描述生成草稿，成功后交由「新增 Agent」表单检查、保存 -->
<template>
  <Dialog title="智能创建" v-model="dialogVisible" width="600px" @close="abort">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="90px">
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="5"
          maxlength="500"
          show-word-limit
          :disabled="formLoading"
          placeholder="描述这个 Agent 的用途、风格和擅长的领域（1–500 字）"
        />
      </el-form-item>
      <el-form-item label="生成模型" prop="modelId">
        <ModelSelect
          v-model="formData.modelId"
          :type="AiModelTypeEnum.CHAT"
          :disabled="formLoading"
          placeholder="默认对话模型"
          class="!w-1/1"
          @loaded="handleModelsLoaded"
        />
      </el-form-item>
      <div class="pl-90px text-12px text-[var(--el-text-color-secondary)]">
        只生成名称、描述、欢迎语、预设问题和系统指令；生成后在新增表单中检查，点击「确定」才会保存。
      </div>
    </el-form>
    <template #footer>
      <el-button type="primary" :loading="formLoading" @click="submitForm">生成草稿</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import type { AiAgentDraftRespVO } from '@/api/ai1/agent'
import { generateAgentDraft } from '@/api/ai1/agent'
import type { AiModelRespVO } from '@/api/ai1/model'
import ModelSelect from '@/views/ai1/model/components/ModelSelect.vue'
import { AiModelTypeEnum } from '@/views/ai1/utils/constants'

/** AI Agent 智能创建表单：只负责生成草稿，不保存 */
defineOptions({ name: 'AiAgentDraftForm' })

const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 表单的加载中：生成草稿时按钮 loading、输入禁用
const formData = reactive({
  description: '',
  modelId: undefined as number | undefined // 生成模型：重置时保留上次的选择
})
const formRules = reactive({
  description: [{ required: true, whitespace: true, message: '描述不能为空', trigger: 'blur' }]
})
const formRef = ref() // 表单 Ref
let controller: AbortController | undefined // 进行中请求的取消控制器

/** 打开弹窗 */
const open = () => {
  dialogVisible.value = true
  resetForm()
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 默认选中第一个对话模型（与服务端默认对话模型一致） */
const handleModelsLoaded = (list: AiModelRespVO[]) => {
  if (!formData.modelId && list.length) {
    formData.modelId = list[0].id
  }
}

const emit = defineEmits<{ success: [draft: AiAgentDraftRespVO] }>() // 定义 success 事件，交出生成的草稿
/** 提交表单：生成草稿，整份返回后一次交出；失败由请求封装提示，描述保持不变，可直接重试 */
const submitForm = async () => {
  // 校验表单
  await formRef.value.validate()
  // 提交请求
  const current = new AbortController()
  controller = current
  formLoading.value = true
  try {
    const draft = await generateAgentDraft(
      { description: formData.description.trim(), modelId: formData.modelId },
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
const abort = () => {
  if (!controller) {
    return
  }
  controller.abort()
  controller = undefined
  formLoading.value = false
}
onBeforeUnmount(abort)

/** 重置表单：丢弃旧请求，清空描述和校验；生成模型保留上次的选择 */
const resetForm = () => {
  abort()
  formData.description = ''
  formRef.value?.clearValidate()
}
</script>
