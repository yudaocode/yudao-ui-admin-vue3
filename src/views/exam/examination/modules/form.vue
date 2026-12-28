<!-- 考试新增和编辑表单，按分组展示；发布后，影响公平的字段不能再修改 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamCertificateTemplateRespVO } from '@/api/exam/certificate/template'
import type { ExamExaminationSaveReqVO } from '@/api/exam/examination'
import type { ExamPaperRespVO } from '@/api/exam/paper'

import { getSimpleCertificateTemplateList } from '@/api/exam/certificate/template'
import { createExam, getExam, updateExam } from '@/api/exam/examination'
import { getSimplePaperList } from '@/api/exam/paper'
import {
  CommonStatusEnum,
  ExamStandardAnswerVisibleTypeEnum,
  ExamStandardAnswerVisibleTypeOptions,
  ExamCategoryTypeEnum,
  ExamDisplayStatusEnum,
  ExamScopeTypeEnum,
  ExamScopeTypeOptions,
  ExamScoreStrategyEnum,
  ExamScoreStrategyOptions,
  ExamScoreVisibleTypeEnum,
  ExamScoreVisibleTypeOptions
} from '@/utils/constants'
import { ExamCategorySelect } from '@/views/exam/category/components'
import { DeptSelect } from '@/views/system/dept/components'
import { UserSelect } from '@/views/system/user/components'

/** 表单数据：日期使用时间戳 */
type ExamFormData = Omit<
  ExamExaminationSaveReqVO,
  'antiCheatConfig' | 'endTime' | 'paperId' | 'passScore' | 'startTime'
> & {
  antiCheatConfig: NonNullable<ExamExaminationSaveReqVO['antiCheatConfig']>
  endTime?: number
  paperId?: number
  passScore?: number
  startTime?: number
}

defineOptions({ name: 'ExamExaminationForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}考试`)
const formLoading = ref(false)
const published = ref(false) // 是否已发布；已发布时，影响公平的字段不能修改
const scorePublished = ref(false) // 是否已公布成绩；已公布时，公布策略不能修改
const hasPassword = ref(false) // 是否已设置口令
const paperName = ref('') // 已使用的试卷名称，试卷停用后仍需要展示
const papers = ref<ExamPaperRespVO[]>([])
const templates = ref<ExamCertificateTemplateRespVO[]>([])
const templateOptions = computed(() => {
  const enabled = templates.value.filter((item) => item.status !== CommonStatusEnum.DISABLE)
  const disabled = templates.value.filter((item) => item.status === CommonStatusEnum.DISABLE)
  return [...enabled, ...disabled]
})

/** 默认的表单数据 */
function getDefaultData(): ExamFormData {
  return {
    name: '',
    categoryId: 0,
    paperId: undefined,
    notice: '',
    startTime: undefined,
    endTime: undefined,
    durationMinutes: 60,
    lateLimitMinutes: 0,
    minSubmitMinutes: 0,
    passScore: undefined,
    maxAttempts: 1,
    scoreStrategy: ExamScoreStrategyEnum.HIGHEST,
    scopeType: ExamScopeTypeEnum.ALL,
    scopeDeptIds: [],
    scopeUserIds: [],
    passwordRequired: false,
    accessPassword: '',
    markerUserIds: [],
    anonymousMark: true,
    antiCheatConfig: {
      shuffleQuestion: true,
      shuffleOption: true,
      maxSwitchCount: 5,
      singleSession: true
    },
    scoreVisibleType: ExamScoreVisibleTypeEnum.IMMEDIATE,
    standardAnswerVisibleType: ExamStandardAnswerVisibleTypeEnum.AFTER_EXAM,
    certificateTemplateId: undefined
  }
}

const formData = ref<ExamFormData>(getDefaultData())
const paper = computed(() => papers.value.find((item) => item.id === formData.value.paperId))
const needMarker = computed(
  () => !!paper.value && paper.value.objectiveScore < paper.value.totalScore
) // 是否有需要人工阅卷的试题
const formRules = computed<FormRules>(() => ({
  name: [
    { required: true, message: '考试名称不能为空', trigger: 'blur' },
    { max: 128, message: '考试名称长度不能超过 128 个字符', trigger: 'blur' }
  ],
  paperId: [{ required: true, message: '试卷不能为空', trigger: 'change' }],
  passScore: [{ required: true, message: '及格分数不能为空', trigger: 'blur' }],
  startTime: [{ required: true, message: '开考时间不能为空', trigger: 'change' }],
  endTime: [
    { required: true, message: '截止时间不能为空', trigger: 'change' },
    { validator: validateEndTime, trigger: 'change' }
  ],
  durationMinutes: [{ required: true, message: '作答限时不能为空', trigger: 'blur' }],
  lateLimitMinutes: [{ required: true, message: '允许迟到时间不能为空', trigger: 'blur' }],
  minSubmitMinutes: [
    { required: true, message: '最短交卷时间不能为空', trigger: 'blur' },
    { validator: validateMinSubmitMinutes, trigger: 'blur' }
  ],
  maxAttempts: [{ required: true, message: '考试次数不能为空', trigger: 'blur' }],
  scopeDeptIds: [{ required: true, message: '部门不能为空', trigger: 'change' }],
  scopeUserIds: [{ required: true, message: '人员不能为空', trigger: 'change' }],
  markerUserIds: [
    { required: needMarker.value, message: '试卷有简答题，阅卷人不能为空', trigger: 'change' }
  ],
  accessPassword: [
    { required: !hasPassword.value, message: '考场口令不能为空', trigger: 'blur' },
    { max: 32, message: '考场口令长度不能超过 32 个字符', trigger: 'blur' }
  ]
}))
const formRef = ref<FormInstance>()

/** 校验截止时间 */
// TODO @AI：inline 进去。agents md 记录下；
function validateEndTime(_rule: unknown, value: number, callback: (error?: Error) => void) {
  callback(
    formData.value.startTime && value <= formData.value.startTime
      ? new Error('截止时间必须晚于开考时间')
      : undefined
  )
}

/** 校验最短交卷时间 */
// TODO @AI：inline 进去。agents md 记录下；
function validateMinSubmitMinutes(
  _rule: unknown,
  value: number,
  callback: (error?: Error) => void
) {
  const { durationMinutes } = formData.value
  callback(
    durationMinutes > 0 && value > durationMinutes
      ? new Error('最短交卷时间不能大于作答限时')
      : undefined
  )
}

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  if (id) {
    formData.value.id = id
  }
  dialogVisible.value = true
  formLoading.value = true
  try {
    // TODO @AI：为什么不使用对应的 select 组件噢，更聚焦呀；
    const [paperList, templateList] = await Promise.all([
      getSimplePaperList(),
      getSimpleCertificateTemplateList()
    ])
    if (!dialogVisible.value) {
      return
    }
    papers.value = paperList
    templates.value = templateList
    if (id) {
      await loadExam(id)
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 加载考试 */
// TODO@AI：inline 到上面去，更聚焦一些呀。然后也不用 dialogVisible。。。把。。。
async function loadExam(id: number) {
  const data = await getExam(id)
  if (!dialogVisible.value) {
    return
  }
  if (!data) {
    message.warning('考试不存在或已删除')
    dialogVisible.value = false
    return
  }
  const defaultData = getDefaultData()
  published.value = data.displayStatus !== ExamDisplayStatusEnum.DRAFT
  scorePublished.value =
    (published.value && data.scoreVisibleType === ExamScoreVisibleTypeEnum.IMMEDIATE) ||
    !!data.scorePublishTime
  hasPassword.value = data.passwordRequired
  paperName.value = data.paperName ?? ''
  // TODO@AI：看看是不是不用这么搞呀。看看怎么简化这块。agents md；
  formData.value = {
    ...defaultData,
    ...data,
    startTime: Number(data.startTime),
    endTime: Number(data.endTime),
    accessPassword: '',
    markerUserIds: data.markerUserIds ?? [],
    scopeDeptIds: data.scopeDeptIds ?? [],
    scopeUserIds: data.scopeUserIds ?? [],
    antiCheatConfig: { ...defaultData.antiCheatConfig, ...data.antiCheatConfig }
  }
}

/** 选择试卷后，默认及格分数为总分的 60%，限时为建议时长 */
function handlePaperChange() {
  if (!paper.value) {
    return
  }
  formData.value.passScore = Math.round(paper.value.totalScore * 60) / 100
  formData.value.durationMinutes = paper.value.suggestMinutes
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as unknown as ExamExaminationSaveReqVO
    await (data.id ? updateExam(data) : createExam(data))
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  published.value = false
  scorePublished.value = false
  hasPassword.value = false
  paperName.value = ''
  formData.value = getDefaultData()
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" max-height="70vh" scroll width="820">
    <ElAlert
      v-if="published"
      :closable="false"
      class="!mb-15px"
      show-icon
      title="考试已发布，置灰的字段不能修改；没有考生开考时，可以撤回后修改"
      type="info"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElDivider content-position="left">基础信息</ElDivider>
      <ElFormItem label="考试名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入考试名称" />
      </ElFormItem>
      <ElFormItem label="分类" prop="categoryId">
        <ExamCategorySelect
          v-if="dialogVisible"
          v-model="formData.categoryId"
          :type="ExamCategoryTypeEnum.EXAM"
        />
      </ElFormItem>
      <ElFormItem label="试卷" prop="paperId">
        <ElInput v-if="published" :model-value="paperName" disabled />
        <ElSelect
          v-else
          v-model="formData.paperId"
          filterable
          placeholder="请选择已发布的试卷"
          @change="handlePaperChange"
        >
          <ElOption v-for="item in papers" :key="item.id" :label="item.name" :value="item.id" />
        </ElSelect>
        <div v-if="paper" class="text-12px text-[var(--el-text-color-secondary)]">
          总分 {{ paper.totalScore }} 分，共 {{ paper.questionCount }} 题，{{
            needMarker ? '包含需要人工阅卷的简答题' : '全部自动判分'
          }}
        </div>
      </ElFormItem>
      <ElFormItem label="及格分数" prop="passScore">
        <ElInputNumber
          v-model="formData.passScore"
          :disabled="published"
          :max="paper?.totalScore"
          :min="0"
          :precision="2"
          class="!w-full"
          controls-position="right"
        />
      </ElFormItem>
      <ElFormItem label="考前须知" prop="notice">
        <Editor v-if="dialogVisible" v-model="formData.notice" height="220px" />
      </ElFormItem>

      <ElDivider content-position="left">时间与次数</ElDivider>
      <ElFormItem label="开考时间" prop="startTime">
        <ElDatePicker
          v-model="formData.startTime"
          :disabled="published"
          class="!w-full"
          placeholder="请选择开考时间"
          type="datetime"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem label="截止时间" prop="endTime">
        <template #label>
          <Tooltip message="考试发布后，截止时间只能延后" title="截止时间" />
        </template>
        <ElDatePicker
          v-model="formData.endTime"
          class="!w-full"
          placeholder="请选择截止时间"
          type="datetime"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem label="作答限时" prop="durationMinutes">
        <template #label>
          <Tooltip message="单位：分钟，0 表示不限" title="作答限时" />
        </template>
        <ElInputNumber
          v-model="formData.durationMinutes"
          :disabled="published"
          :min="0"
          :max="1440"
          :precision="0"
          class="!w-full"
          controls-position="right"
        />
      </ElFormItem>
      <ElFormItem label="允许迟到" prop="lateLimitMinutes">
        <template #label>
          <Tooltip message="单位：分钟，开考后超过该时长不能再进入；0 表示不限" title="允许迟到" />
        </template>
        <ElInputNumber
          v-model="formData.lateLimitMinutes"
          :disabled="published"
          :min="0"
          :max="1440"
          :precision="0"
          class="!w-full"
          controls-position="right"
        />
      </ElFormItem>
      <ElFormItem label="最短交卷" prop="minSubmitMinutes">
        <template #label>
          <Tooltip message="单位：分钟，开考后满该时长才能交卷；0 表示不限" title="最短交卷" />
        </template>
        <ElInputNumber
          v-model="formData.minSubmitMinutes"
          :disabled="published"
          :min="0"
          :max="1440"
          :precision="0"
          class="!w-full"
          controls-position="right"
        />
      </ElFormItem>
      <ElFormItem label="考试次数" prop="maxAttempts">
        <template #label>
          <Tooltip message="0 表示不限次数" title="考试次数" />
        </template>
        <ElInputNumber
          v-model="formData.maxAttempts"
          :disabled="published"
          :min="0"
          :max="100"
          :precision="0"
          class="!w-full"
          controls-position="right"
        />
      </ElFormItem>
      <ElFormItem v-if="formData.maxAttempts !== 1" label="取分策略" prop="scoreStrategy">
        <ElRadioGroup v-model="formData.scoreStrategy" :disabled="published">
          <ElRadio v-for="item in ExamScoreStrategyOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>

      <ElDivider content-position="left">考生与阅卷</ElDivider>
      <ElFormItem label="参考范围" prop="scopeType">
        <ElRadioGroup v-model="formData.scopeType" :disabled="published">
          <ElRadio v-for="item in ExamScopeTypeOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem
        v-if="formData.scopeType === ExamScopeTypeEnum.DEPT"
        label="部门"
        prop="scopeDeptIds"
      >
        <DeptSelect
          v-model="formData.scopeDeptIds"
          :disabled="published"
          multiple
          placeholder="请选择部门，包含下级部门"
        />
      </ElFormItem>
      <ElFormItem
        v-if="formData.scopeType === ExamScopeTypeEnum.USER"
        label="人员"
        prop="scopeUserIds"
      >
        <UserSelect
          v-model="formData.scopeUserIds"
          :disabled="published"
          multiple
          placeholder="请选择人员"
        />
      </ElFormItem>
      <ElFormItem label="阅卷人" prop="markerUserIds">
        <UserSelect
          v-model="formData.markerUserIds"
          :placeholder="needMarker ? '请选择阅卷人' : '全部自动判分时，可以不选'"
          multiple
        />
      </ElFormItem>
      <ElFormItem label="匿名阅卷" prop="anonymousMark">
        <ElSwitch v-model="formData.anonymousMark" />
        <span class="ml-10px text-[var(--el-text-color-secondary)]">
          阅卷人看不到考生的姓名与部门
        </span>
      </ElFormItem>

      <ElDivider content-position="left">考场与公布</ElDivider>
      <ElFormItem label="乱序">
        <ElCheckbox v-model="formData.antiCheatConfig.shuffleQuestion" :disabled="published">
          试题乱序
        </ElCheckbox>
        <ElCheckbox v-model="formData.antiCheatConfig.shuffleOption" :disabled="published">
          选项乱序
        </ElCheckbox>
      </ElFormItem>
      <ElFormItem label="切屏上限">
        <template #label>
          <Tooltip message="超过后自动收卷；0 表示只记录，不收卷" title="切屏上限" />
        </template>
        <ElInputNumber
          v-model="formData.antiCheatConfig.maxSwitchCount"
          :disabled="published"
          :min="0"
          :precision="0"
          class="!w-full"
          controls-position="right"
        />
      </ElFormItem>
      <ElFormItem label="单设备作答">
        <ElSwitch v-model="formData.antiCheatConfig.singleSession" :disabled="published" />
      </ElFormItem>
      <ElFormItem label="考场口令" prop="passwordRequired">
        <ElSwitch v-model="formData.passwordRequired" />
      </ElFormItem>
      <ElFormItem v-if="formData.passwordRequired" label="口令" prop="accessPassword">
        <ElInput
          v-model="formData.accessPassword"
          :placeholder="hasPassword ? '不填写表示不修改' : '请输入考场口令'"
          autocomplete="new-password"
          class="!w-240px"
          show-password
        />
      </ElFormItem>
      <ElFormItem label="成绩公布" prop="scoreVisibleType">
        <ElRadioGroup v-model="formData.scoreVisibleType" :disabled="scorePublished">
          <ElRadio
            v-for="item in ExamScoreVisibleTypeOptions"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="答案公布" prop="standardAnswerVisibleType">
        <ElRadioGroup v-model="formData.standardAnswerVisibleType">
          <ElRadio
            v-for="item in ExamStandardAnswerVisibleTypeOptions"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
        <ElAlert
          v-if="
            formData.standardAnswerVisibleType === ExamStandardAnswerVisibleTypeEnum.AFTER_SCORE
          "
          :closable="false"
          show-icon
          title="先交卷的考生可能把答案透露给还在作答的考生"
          type="warning"
        />
      </ElFormItem>
      <ElFormItem label="证书模板" prop="certificateTemplateId">
        <ElSelect
          v-model="formData.certificateTemplateId"
          clearable
          placeholder="不选择表示不颁发证书"
        >
          <ElOption
            v-for="item in templateOptions"
            :key="item.id"
            :disabled="item.status === CommonStatusEnum.DISABLE"
            :label="item.status === CommonStatusEnum.DISABLE ? `${item.name}（已停用）` : item.name"
            :value="item.id"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
