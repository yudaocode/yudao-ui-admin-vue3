<!-- 极速录题：左侧粘贴文本，右侧实时预检 -->
<script lang="ts" setup>
import type { InputInstance } from 'element-plus'

import type { ExamQuestionImportItemRespVO, ExamQuestionImportRespVO } from '@/api/exam/question'

import { useClipboard, useDebounceFn } from '@vueuse/core'
import { isCancel } from 'axios'

import { importQuestionText, parseQuestionText } from '@/api/exam/question'
import request from '@/config/axios'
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
5. 简答题用“关键词：”列出得分关键词。

资料：
`

const message = useMessage()
const { copy } = useClipboard({ legacy: true })

const dialogVisible = ref(false)
const parseLoading = ref(false)
const submitLoading = ref(false)
const formData = ref<{ bankId?: number; text: string; skipDuplicate: boolean }>(getDefaultData())
const result = ref<ExamQuestionImportRespVO>()
const inputRef = ref<InputInstance>()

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

/** 默认数据 */
function getDefaultData() {
  return {
    bankId: undefined as number | undefined,
    text: '',
    skipDuplicate: true
  }
}

/** 打开弹窗 */
function open(bankId?: number) {
  formData.value = { ...getDefaultData(), bankId }
  result.value = undefined
  dialogVisible.value = true
}

/** 预检文本；发起前取消在途的预检，只展示最后一次的结果 */
async function handleParse() {
  request.cancelRequest(PARSE_URL)
  const { bankId, text } = formData.value
  if (!dialogVisible.value || !bankId || !text.trim()) {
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
    const { bankId, skipDuplicate, text } = formData.value
    const data = await importQuestionText({ bankId: bankId!, text, skipDuplicate })
    message.success(`成功导入 ${data.importCount} 道试题`)
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    submitLoading.value = false
  }
}

watch(() => [formData.value.bankId, formData.value.text], handleParseDebounced)

/** 关闭弹窗时，取消在途的预检 */
watch(dialogVisible, (visible) => {
  if (!visible) {
    request.cancelRequest(PARSE_URL)
    parseLoading.value = false
  }
})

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
      <ElButton plain @click="handleExample">填入示例</ElButton>
      <ElButton plain @click="handleCopyPrompt">复制 AI 提示词</ElButton>
    </div>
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
        <div class="h-520px flex flex-col">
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
        <div v-loading="parseLoading" class="h-520px flex flex-col">
          <ImportResult :result="result" @locate="handleLocate" />
        </div>
      </ElCol>
    </ElRow>
    <template #footer>
      <ElCheckbox v-model="formData.skipDuplicate" class="!mr-20px" label="跳过疑似重复的试题" />
      <ElButton
        :disabled="parseLoading || submitCount === 0"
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
