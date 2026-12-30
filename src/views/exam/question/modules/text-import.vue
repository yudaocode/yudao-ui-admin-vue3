<!-- 极速录题：左侧粘贴文本，右侧实时预检 -->
<script lang="ts" setup>
import type { FormInstance, FormRules, InputInstance } from 'element-plus'

import type {
  ExamQuestionAiGenerateReqVO,
  ExamQuestionImportItemRespVO,
  ExamQuestionImportRespVO,
  ExamQuestionTextImportReqVO
} from '@/api/exam/question'

import { useClipboard, useDebounceFn } from '@vueuse/core'
import { isCancel } from 'axios'

import {
  getQuestionAiEnabled,
  importQuestionText,
  parseQuestionText,
  streamAiGenerateQuestions
} from '@/api/exam/question'
import request from '@/config/axios'
import { stripCodeFence } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { ExamBankSelect } from '@/views/exam/bank/components'

import ImportResult from './import-result.vue'

defineOptions({ name: 'ExamQuestionTextImport' })
const emit = defineEmits<{ success: [] }>()

const EXAMPLE_TEXT = `1. [单选][2分] 我国的火警电话是？
A. 110
B. 119
C. 120
D. 122
答案：B
解析：119 为火警电话。
难度：简单

2. [多选][4分][漏选得半分] 灭火的基本方法有？
A. 冷却法
B. 窒息法
C. 隔离法
D. 助燃法
答案：ABC

3. 疏散通道可以临时堆放货物。
答案：错误

4. 燃烧的三要素是可燃物、____和____。
答案：助燃物|氧化剂；引火源

5. [简答][10分] 请简述发现火情后的处置步骤。
答案：先报警，再扑救初期火灾，最后组织疏散。
关键词：报警、扑救、疏散`
const PARSE_URL = '/exam/question/parse-text' // 预检接口地址，用于取消在途的预检请求
const PROMPT_TEXT = `请把下面的资料整理成考试题，严格按以下格式输出，不要输出其它内容：
1. 每道题以“序号. ”开头，之后依次为 [题型][分值]，题型为 单选、多选、判断、填空、简答；
2. 选项每行一个，以“A. ”开头；
3. 答案以“答案：”开头：多选写成 ABC；判断写 正确 或 错误；填空用 ； 分隔多个空，用 | 分隔等价答案，题干中用 ____ 表示空位；
4. 解析以“解析：”开头，难度以“难度：”开头，取值为 简单、中等、困难；
5. 简答题用“关键词：”列出得分关键词，用 、 分隔多个得分点，用 | 分隔同一个得分点的同义词。

资料：
`

const message = useMessage()
const { copy } = useClipboard({ legacy: true })

const dialogVisible = ref(false)
const parseLoading = ref(false)
const submitLoading = ref(false)
const defaultData: { bankId?: number; text: string; skipDuplicate: boolean } = {
  bankId: undefined,
  text: '',
  skipDuplicate: true
}
const formData = ref({ ...defaultData })
const result = ref<ExamQuestionImportRespVO>()
const inputRef = ref<InputInstance>()
const aiEnabled = ref(false) // 是否配置了 AI 模型
const aiExpanded = ref(false) // 是否展开 AI 智能出题
const aiLoading = ref(false) // 是否正在 AI 出题
const defaultAiData: Partial<ExamQuestionAiGenerateReqVO> = {
  topic: '',
  type: undefined,
  difficulty: undefined,
  count: 5,
  requirement: ''
}
const aiFormData = ref<Partial<ExamQuestionAiGenerateReqVO>>({ ...defaultAiData })
const aiFormRules = reactive<FormRules<ExamQuestionAiGenerateReqVO>>({
  topic: [{ required: true, whitespace: true, message: '出题主题不能为空', trigger: 'blur' }],
  count: [{ required: true, message: '题数不能为空', trigger: 'blur' }]
})
const aiFormRef = ref<FormInstance>()
let aiController: AbortController | undefined // 用于停止 AI 出题

const lineCount = computed(() => {
  const text = formData.value.text
  return text ? text.split('\n').length : 0
}) // 文本的行数
const submitCount = computed(() => {
  const items = result.value?.items ?? []
  return items.filter(
    (item) =>
      (!item.errors || item.errors.length === 0) &&
      (!formData.value.skipDuplicate || !item.duplicate)
  ).length
})

/** 打开弹窗 */
function open(bankId?: number) {
  formData.value = { ...defaultData, bankId }
  result.value = undefined
  aiExpanded.value = false
  aiFormData.value = { ...defaultAiData }
  dialogVisible.value = true
  getQuestionAiEnabled().then((enabled) => (aiEnabled.value = enabled))
}

/** 预检文本；发起前取消在途的预检，只展示最后一次的结果；AI 出题时文本不完整，结束后再预检 */
async function handleParse() {
  request.cancelRequest(PARSE_URL)
  const { bankId, text } = formData.value
  if (!dialogVisible.value || aiLoading.value || !bankId || !text.trim()) {
    result.value = undefined
    parseLoading.value = false
    return
  }
  parseLoading.value = true
  try {
    result.value = await parseQuestionText({ bankId, text })
    parseLoading.value = false
  } catch (error) {
    // 被新的预检或关闭弹窗取消时，加载状态由后者负责
    if (isCancel(error)) {
      return
    }
    result.value = undefined
    parseLoading.value = false
    throw error
  }
}
const handleParseDebounced = useDebounceFn(handleParse, 400)

/** 定位到文本中的对应行 */
function handleLocate(item: ExamQuestionImportItemRespVO) {
  const textarea = inputRef.value?.textarea
  if (!textarea) {
    return
  }
  const lines = formData.value.text.split('\n')
  const start = lines.slice(0, item.startLine - 1).reduce((sum, line) => sum + line.length + 1, 0)
  const end = lines.slice(0, item.endLine).reduce((sum, line) => sum + line.length + 1, 0) - 1
  textarea.focus()
  textarea.setSelectionRange(start, end)
  // 文本框不会自动滚动到选区，按行高计算位置
  const lineHeight = Number.parseFloat(getComputedStyle(textarea).lineHeight) || 21
  textarea.scrollTop = Math.max(0, (item.startLine - 3) * lineHeight)
}

/** 填入示例 */
function handleExample() {
  formData.value.text = EXAMPLE_TEXT
}

/** 复制 AI 提示词 */
async function handleCopyPrompt() {
  await copy(PROMPT_TEXT)
  message.success('复制成功，可粘贴到 AI 对话中使用')
}

/** AI 出题：实时追加到试题文本的末尾，结束后自动预检 */
async function handleAiGenerate() {
  // 校验表单
  const valid = await aiFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const oldText = formData.value.text.trimEnd()
  const prefix = oldText ? `${oldText}\n\n` : ''
  let content = ''
  aiController = new AbortController()
  aiLoading.value = true
  result.value = undefined
  try {
    await streamAiGenerateQuestions(aiFormData.value as ExamQuestionAiGenerateReqVO, {
      ctrl: aiController,
      onMessage: async (text) => {
        content += text
        formData.value.text = prefix + stripCodeFence(content)
        // 滚动到底部
        await nextTick()
        const textarea = inputRef.value?.textarea
        if (textarea) {
          textarea.scrollTop = textarea.scrollHeight
        }
      },
      onError: (msg) => message.error(msg)
    })
  } finally {
    aiLoading.value = false
    handleParseDebounced()
  }
}

/** 停止 AI 出题，保留已生成的内容 */
function stopAiGenerate() {
  aiController?.abort()
}

/** 提交导入；有错误的试题不会导入 */
async function submitForm() {
  if (result.value?.errorCount) {
    try {
      await message.confirm(
        `有 ${result.value.errorCount} 道试题存在错误，只导入通过的 ${submitCount.value} 道，确认继续吗？`
      )
    } catch {
      return
    }
  }
  submitLoading.value = true
  try {
    const data = await importQuestionText(formData.value as ExamQuestionTextImportReqVO)
    message.success(`成功导入 ${data.importCount} 道试题`)
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    submitLoading.value = false
  }
}

watch(() => [formData.value.bankId, formData.value.text], handleParseDebounced)

/** 关闭弹窗时，停止 AI 出题，并取消在途的预检 */
watch(dialogVisible, (visible) => {
  if (!visible) {
    stopAiGenerate()
    request.cancelRequest(PARSE_URL)
    parseLoading.value = false
  }
})

/** 卸载 */
onBeforeUnmount(stopAiGenerate)

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="极速录题" width="1200">
    <div class="mb-10px flex flex-wrap items-center gap-10px">
      <span>导入到</span>
      <div class="w-260px">
        <ExamBankSelect v-if="dialogVisible" v-model="formData.bankId" :clearable="false" />
      </div>
      <ElButton :disabled="aiLoading" plain @click="handleExample">填入示例</ElButton>
      <ElButton class="!ml-0" plain @click="handleCopyPrompt">复制 AI 提示词</ElButton>
      <ElTooltip
        :disabled="aiEnabled"
        content="当前未配置 Spring AI ChatModel，配置后即可使用 AI 出题"
        placement="top"
      >
        <!-- 禁用的按钮不响应鼠标，由外层元素触发提示 -->
        <span class="inline-flex">
          <ElButton :disabled="!aiEnabled" plain type="primary" @click="aiExpanded = !aiExpanded">
            <Icon class="mr-5px" icon="ep:magic-stick" />
            AI 智能出题
            <Icon :icon="aiExpanded ? 'ep:arrow-up' : 'ep:arrow-down'" class="ml-5px" />
          </ElButton>
        </span>
      </ElTooltip>
    </div>

    <!-- AI 智能出题 -->
    <ElForm
      v-if="aiExpanded"
      ref="aiFormRef"
      :disabled="aiLoading"
      :model="aiFormData"
      :rules="aiFormRules"
      class="mb-10px rounded-4px bg-[var(--el-fill-color-lighter)] px-16px pt-16px"
      label-width="80px"
    >
      <ElRow :gutter="16">
        <ElCol :span="24">
          <ElFormItem label="出题主题" prop="topic">
            <ElInput
              v-model="aiFormData.topic"
              :maxlength="500"
              :rows="2"
              placeholder="请输入主题、知识点，或粘贴背景材料"
              show-word-limit
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8" :xs="24">
          <ElFormItem label="题型" prop="type">
            <ElSelect v-model="aiFormData.type" clearable placeholder="综合出题">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8" :xs="24">
          <ElFormItem label="难度" prop="difficulty">
            <ElSelect v-model="aiFormData.difficulty" clearable placeholder="不限">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_DIFFICULTY)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8" :xs="24">
          <ElFormItem label="题数" prop="count">
            <ElInputNumber
              v-model="aiFormData.count"
              :max="20"
              :min="1"
              :precision="0"
              class="!w-full"
              controls-position="right"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="补充要求" prop="requirement">
            <div class="w-full flex gap-10px">
              <ElInput
                v-model="aiFormData.requirement"
                :maxlength="500"
                class="!flex-1"
                placeholder="选填，如：结合办公场景，避免偏题怪题"
              />
              <!-- 表单在生成时整体禁用，停止按钮需要单独保持可用 -->
              <ElButton v-if="aiLoading" :disabled="false" type="danger" @click="stopAiGenerate">
                停止生成
              </ElButton>
              <ElButton
                v-else
                :disabled="!formData.bankId"
                type="primary"
                @click="handleAiGenerate"
              >
                AI 生成
              </ElButton>
            </div>
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <ElAlert
      v-if="!formData.bankId"
      :closable="false"
      class="mb-10px"
      title="请先选择题库，再粘贴试题"
      type="warning"
      show-icon
    />
    <ElRow :gutter="16">
      <ElCol :span="12" :xs="24">
        <div :class="aiExpanded ? 'h-360px' : 'h-520px'" class="flex flex-col">
          <!-- 概述栏：与右侧预检结果的顶栏同高 -->
          <div class="mb-8px flex h-28px items-center justify-between">
            <span class="text-[var(--el-text-color-regular)]">试题文本</span>
            <span class="text-12px text-[var(--el-text-color-secondary)]">
              共 {{ lineCount }} 行
            </span>
          </div>
          <div class="min-h-0 flex-1">
            <ElInput
              ref="inputRef"
              v-model="formData.text"
              :disabled="!formData.bankId"
              :readonly="aiLoading"
              class="h-full font-mono"
              placeholder="粘贴 Word、网页或 AI 生成的试题，右侧会实时展示预检结果"
              resize="none"
              type="textarea"
              wrap="off"
            />
          </div>
        </div>
      </ElCol>
      <ElCol :span="12" :xs="24">
        <div
          v-loading="parseLoading"
          :class="aiExpanded ? 'h-360px' : 'h-520px'"
          class="flex flex-col"
        >
          <ImportResult :result="result" @locate="handleLocate" />
        </div>
      </ElCol>
    </ElRow>
    <template #footer>
      <ElCheckbox v-model="formData.skipDuplicate" class="!mr-20px" label="跳过疑似重复的试题" />
      <ElButton
        :disabled="aiLoading || parseLoading || submitCount === 0"
        :loading="submitLoading"
        type="primary"
        @click="submitForm"
      >
        导入 {{ submitCount }} 道
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>

<style lang="scss" scoped>
:deep(.el-textarea__inner) {
  height: 100%;
}
</style>
