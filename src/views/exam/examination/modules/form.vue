<!-- 考试新增和编辑表单，按分组展示；发布后，影响公平的字段不能再修改 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamExaminationSaveReqVO } from '@/api/exam/examination'
import type { ExamPaperRespVO } from '@/api/exam/paper'

import { createExam, getExam, updateExam } from '@/api/exam/examination'
import { cloneDeep } from '@/utils'
import {
  ExamStandardAnswerVisibleTypeEnum,
  ExamStandardAnswerVisibleTypeOptions,
  ExamCategoryTypeEnum,
  ExamExaminationDisplayStatusEnum,
  ExamScopeTypeEnum,
  ExamScopeTypeOptions,
  ExamScoreStrategyEnum,
  ExamScoreStrategyOptions,
  ExamScoreVisibleTypeEnum,
  ExamScoreVisibleTypeOptions
} from '@/utils/constants'
import { ExamCategorySelect } from '@/views/exam/category/components'
import { ExamCertificateTemplateSelect } from '@/views/exam/certificate/template/components'
import { ExamPaperSelect } from '@/views/exam/paper/components'
import { DeptSelect } from '@/views/system/dept/components'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'ExamExaminationForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}考试`)
const formLoading = ref(false)
const published = ref(false) // 是否已发布；已发布时，影响公平的字段不能修改
const scorePublished = ref(false) // 是否已公布成绩；已公布时，公布策略不能修改
const hasPassword = ref(false) // 是否已设置口令
const paper = ref<ExamPaperRespVO>() // 选中的试卷，由试卷选择器同步

const defaultData: Partial<ExamExaminationSaveReqVO> = {
  name: '',
  categoryId: 0,
  notice: '',
  durationMinutes: 60,
  lateLimitMinutes: 0,
  minSubmitMinutes: 0,
  maxAttempts: 1,
  scoreStrategy: ExamScoreStrategyEnum.HIGHEST,
  scopeType: ExamScopeTypeEnum.ALL,
  scopeDeptIds: [],
  scopeUserIds: [],
  passwordRequired: false,
  accessPassword: '',
  markerUserIds: [],
  anonymousMark: true,
  markStartTime: undefined,
  markEndTime: undefined,
  antiCheatConfig: {
    shuffleQuestion: true,
    shuffleOption: true,
    maxSwitchCount: 5,
    singleSession: true,
    watermarkEnabled: false,
    forbidCopy: false
  },
  scoreVisibleType: ExamScoreVisibleTypeEnum.IMMEDIATE,
  standardAnswerVisibleType: ExamStandardAnswerVisibleTypeEnum.AFTER_EXAM,
  rankVisible: false
}
const formData = ref<Partial<ExamExaminationSaveReqVO>>(cloneDeep(defaultData))
const needMarker = computed(
  () => !!paper.value && paper.value.objectiveScore < paper.value.totalScore
) // 是否有需要人工阅卷的试题
const paperSummary = computed(() => {
  if (!paper.value) {
    return ''
  }
  const { totalScore, questionCount } = paper.value
  const markText = needMarker.value ? '含人工阅卷题' : '全部自动判分'
  return `总分 ${totalScore} 分，共 ${questionCount} 题，${markText}`
}) // 选中试卷的总分、题数与阅卷方式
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
    {
      validator: (_rule, value: number, callback) => {
        const { startTime } = formData.value
        callback(
          startTime && value <= Number(startTime)
            ? new Error('截止时间必须晚于开考时间')
            : undefined
        )
      },
      trigger: 'change'
    }
  ],
  durationMinutes: [{ required: true, message: '作答限时不能为空', trigger: 'blur' }],
  lateLimitMinutes: [{ required: true, message: '允许迟到时间不能为空', trigger: 'blur' }],
  minSubmitMinutes: [
    { required: true, message: '最短交卷时间不能为空', trigger: 'blur' },
    {
      validator: (_rule, value: number, callback) => {
        const { durationMinutes } = formData.value
        callback(
          !!durationMinutes && value > durationMinutes
            ? new Error('最短交卷时间不能大于作答限时')
            : undefined
        )
      },
      trigger: 'blur'
    }
  ],
  maxAttempts: [{ required: true, message: '考试次数不能为空', trigger: 'blur' }],
  scopeDeptIds: [{ required: true, message: '部门不能为空', trigger: 'change' }],
  scopeUserIds: [{ required: true, message: '人员不能为空', trigger: 'change' }],
  markEndTime: [
    {
      validator: (_rule, value: number | null, callback) => {
        const { markStartTime } = formData.value
        callback(
          value && markStartTime && value <= Number(markStartTime)
            ? new Error('阅卷截止时间必须晚于阅卷开始时间')
            : undefined
        )
      },
      trigger: 'change'
    }
  ],
  markerUserIds: [
    { required: needMarker.value, message: '试卷有简答题，阅卷人不能为空', trigger: 'change' }
  ],
  accessPassword: [
    { required: !hasPassword.value, message: '考场口令不能为空', trigger: 'blur' },
    { max: 32, message: '考场口令长度不能超过 32 个字符', trigger: 'blur' }
  ]
}))
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getExam(id)
    if (!data) {
      message.warning('考试不存在或已删除')
      dialogVisible.value = false
      return
    }
    published.value = data.displayStatus !== ExamExaminationDisplayStatusEnum.DRAFT
    scorePublished.value =
      (published.value && data.scoreVisibleType === ExamScoreVisibleTypeEnum.IMMEDIATE) ||
      !!data.scorePublishTime
    hasPassword.value = data.passwordRequired
    formData.value = {
      ...data,
      accessPassword: '',
      // 旧考试没有水印、禁止复制的配置，视为关闭
      antiCheatConfig: {
        ...data.antiCheatConfig,
        watermarkEnabled: data.antiCheatConfig.watermarkEnabled ?? false,
        forbidCopy: data.antiCheatConfig.forbidCopy ?? false
      }
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 选择试卷后，默认及格分数为总分的 60%，限时为建议时长 */
function handlePaperChange(value?: ExamPaperRespVO) {
  if (!value) {
    return
  }
  formData.value.passScore = Math.round(value.totalScore * 60) / 100
  formData.value.durationMinutes = value.suggestMinutes
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ExamExaminationSaveReqVO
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
  paper.value = undefined
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" max-height="70vh" scroll width="860">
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
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem label="考试名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入考试名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="分类" prop="categoryId">
            <ExamCategorySelect
              v-if="dialogVisible"
              v-model="formData.categoryId"
              :type="ExamCategoryTypeEnum.EXAM"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="试卷" prop="paperId">
            <!-- 已发布时不能更换试卷；已停用的试卷仍在选择器中回显 -->
            <ExamPaperSelect
              v-model="formData.paperId"
              v-model:paper="paper"
              :disabled="published"
              class="!w-full"
              @change="handlePaperChange"
            />
            <div
              v-if="paper"
              class="whitespace-nowrap text-12px text-[var(--el-text-color-secondary)]"
            >
              {{ paperSummary }}
            </div>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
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
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="考前须知" prop="notice">
            <Editor v-if="dialogVisible" v-model="formData.notice" height="180px" />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElDivider content-position="left">时间与次数</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="12">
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
        </ElCol>
        <ElCol :span="12">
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
        </ElCol>
        <ElCol :span="12">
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
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="允许迟到" prop="lateLimitMinutes">
            <template #label>
              <Tooltip
                message="单位：分钟，开考后超过该时长不能再进入；0 表示不限"
                title="允许迟到"
              />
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
        </ElCol>
        <ElCol :span="12">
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
        </ElCol>
        <ElCol :span="12">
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
        </ElCol>
        <ElCol v-if="formData.maxAttempts !== 1" :span="24">
          <ElFormItem label="取分策略" prop="scoreStrategy">
            <ElRadioGroup v-model="formData.scoreStrategy" :disabled="published">
              <ElRadio
                v-for="item in ExamScoreStrategyOptions"
                :key="item.value"
                :value="item.value"
              >
                {{ item.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElDivider content-position="left">考生与阅卷</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem label="参考范围" prop="scopeType">
            <ElRadioGroup v-model="formData.scopeType" :disabled="published">
              <ElRadio v-for="item in ExamScopeTypeOptions" :key="item.value" :value="item.value">
                {{ item.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="匿名阅卷" prop="anonymousMark">
            <template #label>
              <Tooltip message="阅卷人看不到考生的姓名与部门" title="匿名阅卷" />
            </template>
            <ElSwitch v-model="formData.anonymousMark" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="formData.scopeType === ExamScopeTypeEnum.DEPT" :span="24">
          <ElFormItem label="部门" prop="scopeDeptIds">
            <DeptSelect
              v-model="formData.scopeDeptIds"
              :disabled="published"
              multiple
              placeholder="请选择部门，包含下级部门"
            />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="formData.scopeType === ExamScopeTypeEnum.USER" :span="24">
          <ElFormItem label="人员" prop="scopeUserIds">
            <UserSelect
              v-model="formData.scopeUserIds"
              :disabled="published"
              multiple
              placeholder="请选择人员"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="阅卷人" prop="markerUserIds">
            <UserSelect
              v-model="formData.markerUserIds"
              :placeholder="needMarker ? '请选择阅卷人' : '全部自动判分时，可以不选'"
              multiple
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="阅卷开始" prop="markStartTime">
            <template #label>
              <Tooltip
                message="早于该时间，阅卷人不能领取和批改；不填表示不限制"
                title="阅卷开始"
              />
            </template>
            <ElDatePicker
              v-model="formData.markStartTime"
              class="!w-full"
              placeholder="不填表示不限制"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="阅卷截止" prop="markEndTime">
            <template #label>
              <Tooltip
                message="晚于该时间，阅卷人不能领取和批改；不填表示不限制"
                title="阅卷截止"
              />
            </template>
            <ElDatePicker
              v-model="formData.markEndTime"
              class="!w-full"
              placeholder="不填表示不限制"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElDivider content-position="left">考场与公布</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem label="乱序">
            <ElCheckbox v-model="formData.antiCheatConfig!.shuffleQuestion" :disabled="published">
              试题乱序
            </ElCheckbox>
            <ElCheckbox v-model="formData.antiCheatConfig!.shuffleOption" :disabled="published">
              选项乱序
            </ElCheckbox>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="切屏上限">
            <template #label>
              <Tooltip message="超过后自动收卷；0 表示只记录，不收卷" title="切屏上限" />
            </template>
            <ElInputNumber
              v-model="formData.antiCheatConfig!.maxSwitchCount"
              :disabled="published"
              :min="0"
              :precision="0"
              class="!w-full"
              controls-position="right"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="单设备作答">
            <ElSwitch v-model="formData.antiCheatConfig!.singleSession" :disabled="published" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="考场保护">
            <template #label>
              <Tooltip
                message="防拍屏水印：平铺考生姓名、考试名称与当前时间；禁止复制：同时禁用右键菜单与相关快捷键，输入框内不受影响"
                title="考场保护"
              />
            </template>
            <ElCheckbox v-model="formData.antiCheatConfig!.watermarkEnabled" :disabled="published">
              防拍屏水印
            </ElCheckbox>
            <ElCheckbox v-model="formData.antiCheatConfig!.forbidCopy" :disabled="published">
              禁止复制
            </ElCheckbox>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="考场口令" prop="passwordRequired">
            <ElSwitch v-model="formData.passwordRequired" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="formData.passwordRequired" :span="12">
          <ElFormItem label="口令" prop="accessPassword">
            <ElInput
              v-model="formData.accessPassword"
              :placeholder="hasPassword ? '不填写表示不修改' : '请输入考场口令'"
              autocomplete="new-password"
              show-password
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="证书模板" prop="certificateTemplateId">
            <ExamCertificateTemplateSelect
              v-model="formData.certificateTemplateId"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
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
        </ElCol>
        <ElCol :span="24">
          <ElFormItem prop="rankVisible">
            <template #label>
              <Tooltip message="成绩公布后，考生可查看个人名次与成绩排行榜" title="公布排名" />
            </template>
            <ElSwitch v-model="formData.rankVisible" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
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
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
