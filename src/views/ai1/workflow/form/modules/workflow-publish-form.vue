<!-- AI 工作流：发布弹窗。完整校验已保存的草稿，填写发布说明后发布为新版本 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'
import type { WorkflowGraphError } from '@/views/ai1/workflow/utils'
import { getWorkflow, publishWorkflow, validateWorkflow } from '@/api/ai1/workflow'

defineOptions({ name: 'AiWorkflowPublishForm' })

const emit = defineEmits<{
  success: [version: number] // 发布成功，参数为新的版本号
}>()

const REMARK_MAX_LENGTH = 512 // 发布说明的长度上限
const ERROR_DISPLAY_LIMIT = 5 // 最多展示的校验错误条数

const message = useMessage()
const visible = ref(false)
const validating = ref(false) // 草稿校验中
const submitting = ref(false) // 发布中
const workflowId = ref<number>() // 工作流编号
const workflowName = ref('') // 工作流名称
const nextVersion = ref(1) // 即将发布的版本号
const errors = ref<WorkflowGraphError[]>([]) // 草稿的校验错误
const unchanged = ref(false) // 草稿与线上版本一致：不能重复发布
const formData = reactive({ remark: '' })
const formRules = {
  remark: [
    { required: true, whitespace: true, message: '发布说明不能为空', trigger: 'blur' },
    {
      max: REMARK_MAX_LENGTH,
      message: `发布说明不能超过 ${REMARK_MAX_LENGTH} 个字符`,
      trigger: 'blur'
    }
  ]
}
const formRef = ref<FormInstance>()

/** 打开弹窗：读取已保存的草稿并完整校验 */
async function open(id: number) {
  visible.value = true
  workflowId.value = id
  workflowName.value = ''
  errors.value = []
  unchanged.value = false
  formData.remark = ''
  formRef.value?.clearValidate()
  validating.value = true
  try {
    const workflow = await getWorkflow(id)
    workflowName.value = workflow.name
    nextVersion.value = (workflow.version || 0) + 1
    unchanged.value = !!workflow.version && workflow.draftChanged === false
    const result = await validateWorkflow({ graph: workflow.graph || '' })
    errors.value = result.errors || []
  } catch {
    // 错误已由请求拦截器提示；读取失败时关闭弹窗
    visible.value = false
  } finally {
    validating.value = false
  }
}

/** 发布 */
async function handleSubmit() {
  // 校验不通过时只在表单项下提示，不抛出未处理的异常
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  submitting.value = true
  try {
    const version = await publishWorkflow({
      id: workflowId.value!,
      remark: formData.remark.trim()
    })
    message.success(`已发布为 v${version}`)
    visible.value = false
    emit('success', version)
  } finally {
    submitting.value = false
  }
}

/** 供设计页打开发布弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="visible" title="发布工作流" width="560px">
    <div v-loading="validating" class="min-h-80px">
      <div class="mb-12px flex items-center gap-8px text-14px">
        <span class="truncate font-600" :title="workflowName">{{ workflowName }}</span>
        <el-tag type="primary" effect="plain" class="flex-shrink-0">
          将发布为 v{{ nextVersion }}
        </el-tag>
      </div>
      <!-- 校验结果：发布的是已保存的草稿 -->
      <el-alert
        v-if="!validating && errors.length === 0 && unchanged"
        :title="`草稿与线上版本 v${nextVersion - 1} 一致，修改并保存后再发布`"
        type="warning"
        :closable="false"
        show-icon
        class="!mb-12px"
      />
      <el-alert
        v-if="!validating && errors.length === 0 && !unchanged"
        title="草稿校验通过，可以发布"
        type="success"
        :closable="false"
        show-icon
        class="!mb-12px"
      />
      <el-alert
        v-if="!validating && errors.length > 0"
        :title="`草稿有 ${errors.length} 处问题，修改并保存后才能发布`"
        type="error"
        :closable="false"
        show-icon
        class="!mb-12px"
      >
        <div
          v-for="(error, index) in errors.slice(0, ERROR_DISPLAY_LIMIT)"
          :key="index"
          class="leading-20px"
        >
          {{ index + 1 }}. {{ error.message }}
        </div>
        <div v-if="errors.length > ERROR_DISPLAY_LIMIT" class="leading-20px">
          … 其余 {{ errors.length - ERROR_DISPLAY_LIMIT }} 处请在画布里点「校验」查看
        </div>
      </el-alert>
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="80px">
        <el-form-item label="发布说明" prop="remark">
          <el-input
            v-model="formData.remark"
            type="textarea"
            :rows="4"
            :maxlength="REMARK_MAX_LENGTH"
            show-word-limit
            placeholder="请输入这个版本的变更说明"
          />
        </el-form-item>
      </el-form>
      <div class="text-12px leading-20px text-[var(--el-text-color-secondary)]">
        发布后 Agent、定时任务、API 调用将使用新版本，草稿调试不受影响；版本发布后不可修改。
      </div>
    </div>
    <template #footer>
      <el-button @click="visible = false">取 消</el-button>
      <el-button
        type="primary"
        :disabled="validating || errors.length > 0 || unchanged"
        :loading="submitting"
        @click="handleSubmit"
      >
        发 布
      </el-button>
    </template>
  </Dialog>
</template>
