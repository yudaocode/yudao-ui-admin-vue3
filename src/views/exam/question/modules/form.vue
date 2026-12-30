<!-- 试题新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamQuestionSaveReqVO } from '@/api/exam/question'

import {
  createQuestion,
  getQuestion,
  getQuestionAiEnabled,
  streamAiGenerateAnalysis,
  updateQuestion
} from '@/api/exam/question'
import { FileUpload } from '@/components/upload'
import { cloneDeep, escapeHtml, htmlToText, stripCodeFence } from '@/utils'
import {
  CommonStatusEnum,
  DICT_TYPE,
  ExamCategoryTypeEnum,
  ExamJudgeAnswerOptions,
  ExamPartialScoreModeEnum,
  ExamPartialScoreModeOptions,
  ExamQuestionDifficultyEnum,
  ExamQuestionTypeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { ExamBankSelect } from '@/views/exam/bank/components'
import { ExamCategorySelect } from '@/views/exam/category/components'
import { ExamFormulaDialog, ExamRichText } from '@/views/exam/question/components'
import { appendFormulaToHtml, formatOptionKeys, hasFormula } from '@/views/exam/utils'

defineOptions({ name: 'ExamQuestionForm' })
const emit = defineEmits<{ success: [] }>()

const OPTION_MIN_COUNT = 2 // 选项的最小数量
const OPTION_MAX_COUNT = 8 // 选项的最大数量
const OPTION_KEYS = 'ABCDEFGH'
const AI_ANSWER_MAX_LENGTH = 2000 // AI 生成解析时，标准答案摘要的最大长度

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}试题`)
const formLoading = ref(false)
const defaultData: Partial<ExamQuestionSaveReqVO> = {
  knowledgeId: 0,
  type: ExamQuestionTypeEnum.SINGLE,
  difficulty: ExamQuestionDifficultyEnum.MEDIUM,
  stem: '',
  options: [...OPTION_KEYS.slice(0, 4)].map((key) => ({ key, content: '' })),
  standardAnswer: { values: [], blanks: [[]], text: '', keywords: [] },
  scoreRule: {
    partialScoreMode: ExamPartialScoreModeEnum.HALF,
    blankOrdered: true,
    ignoreCase: true,
    blankContain: false,
    blankWeights: [],
    keywordAutoScore: false,
    keywordWeights: []
  },
  mediaConfig: { audioUrl: '', audioPlayLimit: undefined, videoUrl: '' },
  analysis: '',
  allowAttachment: false,
  defaultScore: 2,
  status: CommonStatusEnum.ENABLE
}
const formData = ref<Partial<ExamQuestionSaveReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules<ExamQuestionSaveReqVO>>({
  bankId: [{ required: true, message: '题库不能为空', trigger: 'change' }],
  type: [{ required: true, message: '题型不能为空', trigger: 'change' }],
  difficulty: [{ required: true, message: '难度不能为空', trigger: 'change' }],
  stem: [{ required: true, message: '题干不能为空', trigger: 'blur' }],
  defaultScore: [{ required: true, message: '默认分值不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const audioUploadRef = ref<InstanceType<typeof FileUpload>>()
const videoUploadRef = ref<InstanceType<typeof FileUpload>>()
const isChoice = computed(
  () =>
    formData.value.type === ExamQuestionTypeEnum.SINGLE ||
    formData.value.type === ExamQuestionTypeEnum.MULTIPLE
)
const singleAnswer = computed({
  get: () => formData.value.standardAnswer?.values?.[0],
  set: (value) => (formData.value.standardAnswer!.values = value ? [value] : [])
}) // 单选、判断的答案
const formulaDialogRef = ref<InstanceType<typeof ExamFormulaDialog>>()
const formulaTarget = ref<'analysis' | 'stem' | number>('stem') // 公式插入的位置；数字为选项的下标
const aiEnabled = ref(false) // 是否配置了 AI 模型
const aiLoading = ref(false) // 是否正在生成解析
let aiController: AbortController | undefined // 用于停止生成解析

/** 打开表单 */
async function open(id?: number, bankId?: number) {
  resetForm()
  formData.value.bankId = bankId
  dialogVisible.value = true
  getQuestionAiEnabled().then((enabled) => (aiEnabled.value = enabled)) // 不等待结果，避免影响试题加载
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getQuestion(id)
    if (!data) {
      message.warning('试题不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = data
    // 均分时没有权重，置为空数组，供权重输入框绑定
    const scoreRule = formData.value.scoreRule!
    scoreRule.blankWeights ??= []
    scoreRule.keywordWeights ??= []
    // 没有音频、视频时可能为空，置为空对象，供上传控件绑定
    formData.value.mediaConfig ??= {}
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 切换题型：清空答案与权重，保留题干与选项 */
function handleTypeChange() {
  formData.value.standardAnswer = { values: [], blanks: [[]], text: '', keywords: [] }
  formData.value.scoreRule!.blankWeights = []
  formData.value.scoreRule!.keywordWeights = []
}

/** 删除空位，同步删除对应的权重 */
function handleBlankDelete(index: number) {
  formData.value.standardAnswer!.blanks!.splice(index, 1)
  formData.value.scoreRule!.blankWeights!.splice(index, 1)
}

/** 删除关键词，同步删除对应的权重 */
function handleKeywordDelete(index: number) {
  formData.value.standardAnswer!.keywords!.splice(index, 1)
  formData.value.scoreRule!.keywordWeights!.splice(index, 1)
}

/** 多选题勾选、取消正确选项；答案按选项顺序保存 */
function handleOptionCheck(key: string, checked: boolean) {
  const standardAnswer = formData.value.standardAnswer!
  const values = (standardAnswer.values ?? []).filter((value) => value !== key)
  standardAnswer.values = checked ? [...values, key].sort() : values
}

/** 新增选项 */
function handleOptionAdd() {
  const options = formData.value.options!
  options.push({ key: OPTION_KEYS[options.length], content: '' })
}

/** 删除选项；后面的选项重新编号，答案跟随原来的选项 */
function handleOptionDelete(index: number) {
  const options = formData.value.options!
  const standardAnswer = formData.value.standardAnswer!
  const selected = options.map((option) => !!standardAnswer.values?.includes(option.key!))
  options.splice(index, 1)
  selected.splice(index, 1)
  options.forEach((option, i) => (option.key = OPTION_KEYS[i]))
  standardAnswer.values = options.filter((_, i) => selected[i]).map((option) => option.key!)
}

/** 打开公式弹窗 */
function handleFormula(target: 'analysis' | 'stem' | number) {
  formulaTarget.value = target
  formulaDialogRef.value?.open()
}

/** 插入公式：选项为纯文本，题干与答案解析为富文本 */
function handleFormulaConfirm(formula: string) {
  const target = formulaTarget.value
  if (typeof target === 'number') {
    const option = formData.value.options![target]
    option.content = `${option.content ?? ''}${formula}`
    return
  }
  formData.value[target] = appendFormulaToHtml(formData.value[target] ?? '', formula)
}

/** 获得每空的权重，没有填写的为 undefined */
function getBlankWeights() {
  const { scoreRule, standardAnswer } = formData.value
  return standardAnswer!.blanks!.map((_, index) => scoreRule!.blankWeights![index] ?? undefined)
}

/** 获得填写了内容的关键词与对应的权重 */
function getKeywordItems() {
  const { scoreRule, standardAnswer } = formData.value
  const items = standardAnswer!.keywords!.map((keyword, index) => ({
    keyword: keyword.trim(),
    weight: scoreRule!.keywordWeights![index] ?? undefined
  }))
  return items.filter((item) => item.keyword)
}

/** 判断权重是否只填写了一部分 */
function isPartialWeights(weights: (number | undefined)[]) {
  return weights.includes(undefined) && weights.some((weight) => weight !== undefined)
}

/** 构建提交的权重；全部留空时为 undefined，表示均分 */
function buildWeights(weights: (number | undefined)[]) {
  return weights.some((weight) => weight !== undefined) ? (weights as number[]) : undefined
}

/** 校验题型相关的内容，返回错误提示 */
function validateContent(): string | undefined {
  const { options, type, scoreRule } = formData.value
  const standardAnswer = formData.value.standardAnswer!
  if (isChoice.value && options!.some((option) => !option.content?.trim())) {
    return '选项内容不能为空'
  }
  if (type === ExamQuestionTypeEnum.MULTIPLE && (standardAnswer.values?.length ?? 0) < 2) {
    return '多选题至少选择 2 个正确选项'
  }
  if ((isChoice.value || type === ExamQuestionTypeEnum.JUDGE) && !standardAnswer.values?.length) {
    return '请选择正确答案'
  }
  if (
    type === ExamQuestionTypeEnum.BLANK &&
    standardAnswer.blanks!.some((values) => !values.length)
  ) {
    return '每个空至少填写 1 个答案'
  }
  if (type === ExamQuestionTypeEnum.BLANK && isPartialWeights(getBlankWeights())) {
    return '请填写全部空位的权重，或全部留空按均分计分'
  }
  if (type === ExamQuestionTypeEnum.ESSAY && !standardAnswer.text?.trim()) {
    return '参考答案不能为空'
  }
  if (
    type === ExamQuestionTypeEnum.ESSAY &&
    scoreRule?.keywordAutoScore &&
    !getKeywordItems().length
  ) {
    return '开启关键词自动判分时，至少填写 1 个关键词'
  }
  if (
    type === ExamQuestionTypeEnum.ESSAY &&
    isPartialWeights(getKeywordItems().map((item) => item.weight))
  ) {
    return '请填写全部关键词的权重，或全部留空按均分计分'
  }
  return undefined
}

/** 按题型组装提交的数据，不提交其它题型的内容 */
function buildSubmitData(): Partial<ExamQuestionSaveReqVO> {
  const { scoreRule, ...rest } = formData.value
  const data = {
    ...rest,
    allowAttachment: rest.type === ExamQuestionTypeEnum.ESSAY && rest.allowAttachment // 只有简答题可以上传附件
  }
  const standardAnswer = formData.value.standardAnswer!
  const rule = scoreRule!
  switch (data.type) {
    case ExamQuestionTypeEnum.MULTIPLE: {
      return {
        ...data,
        standardAnswer: { values: standardAnswer.values },
        scoreRule: { partialScoreMode: rule.partialScoreMode }
      }
    }
    case ExamQuestionTypeEnum.BLANK: {
      return {
        ...data,
        options: undefined,
        standardAnswer: { blanks: standardAnswer.blanks },
        scoreRule: {
          blankOrdered: rule.blankOrdered,
          ignoreCase: rule.ignoreCase,
          blankContain: rule.blankContain,
          blankWeights: buildWeights(getBlankWeights())
        }
      }
    }
    case ExamQuestionTypeEnum.ESSAY: {
      const keywordItems = getKeywordItems()
      return {
        ...data,
        options: undefined,
        standardAnswer: {
          text: standardAnswer.text,
          keywords: keywordItems.map((item) => item.keyword)
        },
        scoreRule: {
          keywordAutoScore: rule.keywordAutoScore,
          keywordWeights: buildWeights(keywordItems.map((item) => item.weight))
        }
      }
    }
    default: {
      return {
        ...data,
        options: data.type === ExamQuestionTypeEnum.SINGLE ? data.options : undefined,
        standardAnswer: { values: standardAnswer.values },
        scoreRule: {}
      }
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 上传完成前不提交，否则未完成的音频、视频不会保存
  if (audioUploadRef.value?.uploading || videoUploadRef.value?.uploading) {
    message.warning('音频或视频正在上传中，请稍后提交')
    return
  }
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const error = validateContent()
  if (error) {
    message.warning(error)
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = buildSubmitData() as ExamQuestionSaveReqVO
    if (data.id) {
      await updateQuestion(data)
    } else {
      await createQuestion(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 获得标准答案的文本摘要，用于 AI 生成解析 */
function getStandardAnswerText() {
  const { options, type } = formData.value
  const standardAnswer = formData.value.standardAnswer!
  switch (type) {
    case ExamQuestionTypeEnum.BLANK: {
      return standardAnswer
        .blanks!.map((values, index) => `第 ${index + 1} 空：${values.join(' 或 ') || '未填写'}`)
        .join('；')
    }
    case ExamQuestionTypeEnum.ESSAY: {
      return standardAnswer.text
    }
    default: {
      return formatOptionKeys(type!, standardAnswer.values, options)
    }
  }
}

/** AI 生成解析，实时写入答案解析；已有解析时，确认后覆盖 */
async function handleAiAnalysis() {
  const { options, type } = formData.value
  const stem = htmlToText(formData.value.stem)
  if (!stem) {
    message.warning('请先填写题干的文字内容')
    return
  }
  if (htmlToText(formData.value.analysis)) {
    try {
      await message.confirm('生成的内容会覆盖当前的答案解析，确认继续吗？')
    } catch {
      return
    }
  }
  let content = ''
  aiController = new AbortController()
  aiLoading.value = true
  try {
    await streamAiGenerateAnalysis(
      {
        type: type!,
        stem,
        options: isChoice.value ? options!.filter((option) => option.content?.trim()) : undefined,
        standardAnswerText: getStandardAnswerText()?.slice(0, AI_ANSWER_MAX_LENGTH)
      },
      {
        ctrl: aiController,
        onMessage: (text) => {
          content += text
          formData.value.analysis = escapeHtml(stripCodeFence(content)).replaceAll('\n', '<br>')
        },
        onError: (msg) => message.error(msg)
      }
    )
  } finally {
    aiLoading.value = false
  }
}

/** 停止生成解析，保留已生成的内容 */
function stopAiAnalysis() {
  aiController?.abort()
}

/** 关闭弹窗时，停止生成解析 */
watch(dialogVisible, (visible) => {
  if (!visible) {
    stopAiAnalysis()
  }
})

/** 卸载 */
onBeforeUnmount(stopAiAnalysis)

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="900" scroll max-height="68vh">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      class="pr-10px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12" :xs="24">
          <ElFormItem label="题库" prop="bankId">
            <ExamBankSelect v-if="dialogVisible" v-model="formData.bankId" :clearable="false" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12" :xs="24">
          <ElFormItem label="知识点" prop="knowledgeId">
            <ExamCategorySelect
              v-if="dialogVisible"
              v-model="formData.knowledgeId"
              :type="ExamCategoryTypeEnum.KNOWLEDGE"
              placeholder="请选择知识点"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="题型" prop="type">
            <ElRadioGroup
              v-model="formData.type"
              :disabled="!!formData.id"
              @change="handleTypeChange"
            >
              <ElRadioButton
                v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_TYPE)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadioButton>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12" :xs="24">
          <ElFormItem label="难度" prop="difficulty">
            <ElRadioGroup v-model="formData.difficulty">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_DIFFICULTY)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12" :xs="24">
          <ElFormItem label="默认分值" prop="defaultScore">
            <ElInputNumber
              v-model="formData.defaultScore"
              :min="0.01"
              :max="1000"
              :step="0.5"
              :precision="2"
              controls-position="right"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="题干" prop="stem">
        <div class="w-full">
          <ElButton link size="small" type="primary" @click="handleFormula('stem')">
            插入公式
          </ElButton>
        </div>
        <Editor v-if="dialogVisible" v-model="formData.stem" :height="240" />
        <div
          v-if="hasFormula(formData.stem)"
          class="mt-8px w-full border border-[var(--el-border-color-lighter)] rounded-4px border-solid bg-[var(--el-fill-color-lighter)] px-12px py-8px"
        >
          <div class="mb-4px text-12px text-[var(--el-text-color-secondary)] leading-20px">
            公式实时预览
          </div>
          <ExamRichText :content="formData.stem" class="leading-[1.7] [overflow-wrap:anywhere]" />
        </div>
      </ElFormItem>

      <!-- 题干多媒体 -->
      <ElCard class="mb-18px" header="题干多媒体（可选）" shadow="never">
        <ElFormItem label="题干音频" prop="mediaConfig.audioUrl">
          <FileUpload
            ref="audioUploadRef"
            v-model="formData.mediaConfig!.audioUrl"
            :accept="['mp3', 'wav', 'm4a', 'ogg']"
            :max-number="1"
            :max-size="20"
            directory="exam"
          />
          <audio
            v-if="formData.mediaConfig!.audioUrl"
            :src="formData.mediaConfig!.audioUrl"
            class="h-40px max-w-440px w-full"
            controls
            preload="metadata"
          ></audio>
        </ElFormItem>
        <ElFormItem
          v-if="formData.mediaConfig!.audioUrl"
          label="听力限播次数"
          prop="mediaConfig.audioPlayLimit"
        >
          <template #label>
            <Tooltip message="考场中每位考生最多播放的次数，留空表示不限制" title="听力限播次数" />
          </template>
          <ElInputNumber
            v-model="formData.mediaConfig!.audioPlayLimit"
            :max="20"
            :min="1"
            :precision="0"
            class="!w-full"
            controls-position="right"
            placeholder="不限制"
          />
        </ElFormItem>
        <ElFormItem class="!mb-0" label="题干视频" prop="mediaConfig.videoUrl">
          <FileUpload
            ref="videoUploadRef"
            v-model="formData.mediaConfig!.videoUrl"
            :accept="['mp4', 'webm']"
            :max-number="1"
            :max-size="50"
            directory="exam"
          />
          <video
            v-if="formData.mediaConfig!.videoUrl"
            :src="formData.mediaConfig!.videoUrl"
            class="max-h-240px max-w-440px w-full rounded-6px bg-black"
            controls
            preload="metadata"
          ></video>
        </ElFormItem>
      </ElCard>

      <!-- 单选、多选 -->
      <ElFormItem v-if="isChoice" label="选项" required>
        <template #label>
          <Tooltip message="勾选左侧的选项，设置为正确答案" title="选项" />
        </template>
        <div class="flex w-full flex-col gap-10px">
          <div
            v-for="(option, index) in formData.options"
            :key="index"
            class="flex items-center gap-10px"
          >
            <ElRadio
              v-if="formData.type === ExamQuestionTypeEnum.SINGLE"
              v-model="singleAnswer"
              :value="option.key"
              class="!mr-0 w-50px flex-none"
            >
              {{ option.key }}
            </ElRadio>
            <ElCheckbox
              v-else
              :model-value="!!formData.standardAnswer!.values?.includes(option.key!)"
              class="!mr-0 w-50px flex-none"
              @change="(checked) => handleOptionCheck(option.key!, !!checked)"
            >
              {{ option.key }}
            </ElCheckbox>
            <ElInput
              v-model="option.content"
              :placeholder="`请输入选项 ${option.key} 的内容`"
              :maxlength="2000"
              autosize
              type="textarea"
            />
            <ElButton link type="primary" @click="handleFormula(index)">插入公式</ElButton>
            <ElButton
              link
              type="danger"
              class="!ml-0"
              :disabled="formData.options!.length <= OPTION_MIN_COUNT"
              @click="handleOptionDelete(index)"
            >
              删除
            </ElButton>
          </div>
          <div>
            <ElButton
              plain
              size="small"
              :disabled="formData.options!.length >= OPTION_MAX_COUNT"
              @click="handleOptionAdd"
            >
              新增选项
            </ElButton>
          </div>
        </div>
      </ElFormItem>
      <ElFormItem v-if="formData.type === ExamQuestionTypeEnum.MULTIPLE" label="漏选规则">
        <template #label>
          <Tooltip message="有错选时不得分" title="漏选规则" />
        </template>
        <ElSelect v-model="formData.scoreRule!.partialScoreMode" class="!w-full">
          <ElOption
            v-for="item in ExamPartialScoreModeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>

      <!-- 判断 -->
      <ElFormItem v-if="formData.type === ExamQuestionTypeEnum.JUDGE" label="正确答案" required>
        <ElRadioGroup v-model="singleAnswer">
          <ElRadio v-for="item in ExamJudgeAnswerOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>

      <!-- 填空 -->
      <template v-if="formData.type === ExamQuestionTypeEnum.BLANK">
        <ElFormItem label="填空答案" required>
          <template #label>
            <Tooltip
              message="题干使用 3 个或更多的下划线（___）表示 1 个空，空位数量需要与答案一致；权重全部留空时每空均分"
              title="填空答案"
            />
          </template>
          <div class="flex w-full flex-col gap-10px">
            <div
              v-for="(_, index) in formData.standardAnswer!.blanks"
              :key="index"
              class="flex items-center gap-10px"
            >
              <span class="w-60px flex-none">第 {{ index + 1 }} 空</span>
              <ElInputTag
                v-model="formData.standardAnswer!.blanks![index]"
                placeholder="输入答案后按回车，多个等价答案满足 1 个即可"
              />
              <ElInputNumber
                v-model="formData.scoreRule!.blankWeights![index]"
                :controls="false"
                :max="1000"
                :min="0.01"
                :precision="2"
                class="!w-110px flex-none"
                placeholder="均分"
              />
              <ElButton
                link
                type="danger"
                :disabled="formData.standardAnswer!.blanks!.length <= 1"
                @click="handleBlankDelete(index)"
              >
                删除
              </ElButton>
            </div>
            <div>
              <ElButton plain size="small" @click="formData.standardAnswer!.blanks!.push([])">
                新增空位
              </ElButton>
            </div>
          </div>
        </ElFormItem>
        <ElFormItem label="判分规则">
          <ElCheckbox v-model="formData.scoreRule!.blankOrdered">按空位顺序匹配</ElCheckbox>
          <ElCheckbox v-model="formData.scoreRule!.ignoreCase">忽略大小写</ElCheckbox>
          <ElCheckbox v-model="formData.scoreRule!.blankContain">
            <Tooltip message="开启后，作答包含参考答案即可得分" title="包含匹配" />
          </ElCheckbox>
        </ElFormItem>
      </template>

      <!-- 简答 -->
      <template v-if="formData.type === ExamQuestionTypeEnum.ESSAY">
        <ElFormItem label="参考答案" required>
          <ElInput
            v-model="formData.standardAnswer!.text"
            :maxlength="10000"
            :rows="5"
            placeholder="请输入参考答案，阅卷时展示给阅卷人"
            type="textarea"
          />
        </ElFormItem>
        <ElFormItem label="关键词">
          <template #label>
            <Tooltip
              message="每行 1 个得分点，命中任一同义词即可得分；权重全部留空时各得分点均分"
              title="关键词"
            />
          </template>
          <div class="flex w-full flex-col gap-10px">
            <div
              v-for="(_, index) in formData.standardAnswer!.keywords"
              :key="index"
              class="flex items-center gap-10px"
            >
              <ElInput
                v-model="formData.standardAnswer!.keywords![index]"
                placeholder="多个同义词用 | 分隔，如：断电|切断电源"
              />
              <ElInputNumber
                v-model="formData.scoreRule!.keywordWeights![index]"
                :controls="false"
                :max="1000"
                :min="0.01"
                :precision="2"
                class="!w-110px flex-none"
                placeholder="均分"
              />
              <ElButton link type="danger" @click="handleKeywordDelete(index)">删除</ElButton>
            </div>
            <div>
              <ElButton plain size="small" @click="formData.standardAnswer!.keywords!.push('')">
                新增关键词
              </ElButton>
            </div>
          </div>
        </ElFormItem>
        <ElFormItem label="作答设置">
          <ElCheckbox v-model="formData.scoreRule!.keywordAutoScore">
            按关键词自动判分，不需要人工阅卷
          </ElCheckbox>
          <ElCheckbox v-model="formData.allowAttachment">允许上传附件</ElCheckbox>
        </ElFormItem>
      </template>

      <ElFormItem label="答案解析" prop="analysis">
        <div class="w-full flex items-center gap-12px">
          <ElButton
            :disabled="aiLoading"
            link
            size="small"
            type="primary"
            @click="handleFormula('analysis')"
          >
            插入公式
          </ElButton>
          <ElButton
            v-if="aiLoading"
            class="!ml-0"
            link
            size="small"
            type="danger"
            @click="stopAiAnalysis"
          >
            停止生成
          </ElButton>
          <ElTooltip
            v-else
            :disabled="aiEnabled"
            content="当前未配置 Spring AI ChatModel，配置后即可使用 AI 生成解析"
            placement="top"
          >
            <!-- 禁用的按钮不响应鼠标，由外层元素触发提示 -->
            <span class="inline-flex">
              <ElButton
                :disabled="!aiEnabled"
                link
                size="small"
                type="primary"
                @click="handleAiAnalysis"
              >
                AI 生成解析
              </ElButton>
            </span>
          </ElTooltip>
        </div>
        <Editor
          v-if="dialogVisible"
          v-model="formData.analysis"
          :height="200"
          :readonly="aiLoading"
        />
        <div
          v-if="hasFormula(formData.analysis)"
          class="mt-8px w-full border border-[var(--el-border-color-lighter)] rounded-4px border-solid bg-[var(--el-fill-color-lighter)] px-12px py-8px"
        >
          <div class="mb-4px text-12px text-[var(--el-text-color-secondary)] leading-20px">
            公式实时预览
          </div>
          <ExamRichText
            :content="formData.analysis"
            class="leading-[1.7] [overflow-wrap:anywhere]"
          />
        </div>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElRadioGroup v-model="formData.status">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading || aiLoading" type="primary" @click="submitForm">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>

  <!-- 插入公式弹窗 -->
  <ExamFormulaDialog ref="formulaDialogRef" @confirm="handleFormulaConfirm" />
</template>
