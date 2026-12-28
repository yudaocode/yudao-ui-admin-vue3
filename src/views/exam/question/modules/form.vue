<!-- 试题新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamQuestionOption, ExamQuestionSaveReqVO, ExamScoreRule } from '@/api/exam/question'

import { createQuestion, getQuestion, updateQuestion } from '@/api/exam/question'
import { cloneDeep } from '@/utils'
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

defineOptions({ name: 'ExamQuestionForm' })
const emit = defineEmits<{ success: [] }>()

const OPTION_MIN_COUNT = 2 // 选项的最小数量
const OPTION_MAX_COUNT = 8 // 选项的最大数量
const OPTION_KEYS = 'ABCDEFGH'

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}试题`)
const formLoading = ref(false)
// TODO DONE @AI：默认值，是不是一个变量噢。这里为什么没遵守呀。；3 处合并处理：getDefaultData / getDefaultOptions / getDefaultScoreRule 改为 defaultData / defaultOptions / defaultScoreRule 常量，使用时 cloneDeep，避免共享嵌套引用
const defaultOptions: ExamQuestionOption[] = [...OPTION_KEYS.slice(0, 4)].map((key) => ({
  key,
  content: ''
})) // 默认的 4 个选项
const defaultScoreRule: ExamScoreRule = {
  partialScoreMode: ExamPartialScoreModeEnum.HALF,
  blankOrdered: true,
  ignoreCase: true,
  trimSpace: true,
  keywordAutoScore: false
} // 默认的判分规则
const defaultData: Partial<ExamQuestionSaveReqVO> = {
  // TODO DONE @AI：枚举值？；0 表示未设置（对应后端 ExamQuestionDO.KNOWLEDGE_ID_NONE，非业务枚举；相邻 difficulty 已改为 ExamQuestionDifficultyEnum.MEDIUM）
  knowledgeId: 0,
  type: ExamQuestionTypeEnum.SINGLE,
  // TODO DONE @AI：枚举值？；已改为 ExamQuestionDifficultyEnum.MEDIUM
  difficulty: ExamQuestionDifficultyEnum.MEDIUM,
  stem: '',
  options: defaultOptions,
  standardAnswer: { values: [], blanks: [[]], text: '', keywords: [] },
  scoreRule: defaultScoreRule,
  analysis: '',
  allowAttachment: false,
  defaultScore: 2,
  status: CommonStatusEnum.ENABLE
} // 默认数据；使用时 cloneDeep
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
const isChoice = computed(
  () =>
    formData.value.type === ExamQuestionTypeEnum.SINGLE ||
    formData.value.type === ExamQuestionTypeEnum.MULTIPLE
)
const singleAnswer = computed({
  get: () => formData.value.standardAnswer?.values?.[0],
  set: (value) => (formData.value.standardAnswer!.values = value ? [value] : [])
}) // 单选、判断的答案

/** 打开表单 */
async function open(id?: number, bankId?: number) {
  resetForm()
  formData.value.bankId = bankId
  dialogVisible.value = true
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
    // TODO DONE @AI：后端一般保证了的把，如果是 agents md 里加下；感觉这种不要过度处理；尽量还是保证 formData.value = data；不安掐断过度防御了；；已删除 standardAnswer / scoreRule 的 ??= 兜底，直接 formData.value = data，并记入 AGENTS.md
    formData.value = data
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

/** 切换题型：清空答案，保留题干与选项 */
function handleTypeChange() {
  formData.value.standardAnswer = { values: [], blanks: [[]], text: '', keywords: [] }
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
  if (type === ExamQuestionTypeEnum.ESSAY && !standardAnswer.text?.trim()) {
    return '参考答案不能为空'
  }
  if (
    type === ExamQuestionTypeEnum.ESSAY &&
    scoreRule?.keywordAutoScore &&
    !standardAnswer.keywords?.length
  ) {
    return '开启关键词自动判分时，至少填写 1 个关键词'
  }
  return undefined
}

/** 按题型组装提交的数据，不提交其它题型的内容 */
function buildSubmitData(): Partial<ExamQuestionSaveReqVO> {
  const { scoreRule, ...data } = formData.value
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
          trimSpace: rule.trimSpace
        }
      }
    }
    case ExamQuestionTypeEnum.ESSAY: {
      return {
        ...data,
        options: undefined,
        standardAnswer: { text: standardAnswer.text, keywords: standardAnswer.keywords },
        scoreRule: { keywordAutoScore: rule.keywordAutoScore }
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
      label-width="110px"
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
        <Editor v-if="dialogVisible" v-model="formData.stem" :height="240" />
      </ElFormItem>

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
            <ElButton
              link
              type="danger"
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
        <ElSelect v-model="formData.scoreRule!.partialScoreMode" class="!w-200px">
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
              message="题干使用 3 个或更多的下划线（___）表示 1 个空，空位数量需要与答案一致"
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
              <ElButton
                link
                type="danger"
                :disabled="formData.standardAnswer!.blanks!.length <= 1"
                @click="formData.standardAnswer!.blanks!.splice(index, 1)"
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
          <ElCheckbox v-model="formData.scoreRule!.trimSpace">忽略首尾空格</ElCheckbox>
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
          <ElInputTag
            v-model="formData.standardAnswer!.keywords"
            placeholder="输入关键词后按回车"
          />
        </ElFormItem>
        <ElFormItem label="作答设置">
          <ElCheckbox v-model="formData.scoreRule!.keywordAutoScore">
            按关键词自动判分，不需要人工阅卷
          </ElCheckbox>
          <ElCheckbox v-model="formData.allowAttachment">允许上传附件</ElCheckbox>
        </ElFormItem>
      </template>

      <ElFormItem label="答案解析" prop="analysis">
        <Editor v-if="dialogVisible" v-model="formData.analysis" :height="200" />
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
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
