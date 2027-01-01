<!-- 批量生成预约时段 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  SurveyOptionQuotaCreateBookingListReqVO,
  SurveyOptionQuotaCreateBookingListRespVO
} from '@/api/survey/survey/option-quota'

import dayjs from 'dayjs'

import { createSurveyBookingQuotaList } from '@/api/survey/survey/option-quota'
import { cloneDeep } from '@/utils'
import { SurveyQuestionTypeEnum, SurveyWeekdayOptions } from '@/utils/constants'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyQuotaBookingForm' })
const emit = defineEmits<{ success: [] }>()

const MAX_SLOTS_PER_REQUEST = 1000 // 每题单次生成上限
const MAX_SLOTS_PER_QUESTION = 2000 // 单题累计上限

const message = useMessage()
const { questions, readonly, setting } = useSettingContext()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Omit<SurveyOptionQuotaCreateBookingListReqVO, 'questionKey' | 'surveyId'> & {
  questionKeys: string[] // 预约题，提交时逐题生成
} = {
  questionKeys: [],
  startDate: '',
  endDate: '',
  weekdays: [1, 2, 3, 4, 5],
  startTime: '09:00',
  endTime: '18:00',
  intervalMinutes: 60,
  breakMinutes: 0,
  limitCount: 1,
  updateExisting: false
}
const formData = ref(cloneDeep(defaultData))
const formRules: FormRules = {
  questionKeys: [{ required: true, type: 'array', message: '预约题不能为空', trigger: 'change' }],
  startDate: [{ required: true, message: '日期范围不能为空', trigger: 'change' }],
  weekdays: [{ required: true, type: 'array', message: '请至少选择一天', trigger: 'change' }],
  startTime: [{ validator: validateTime, trigger: 'change' }],
  intervalMinutes: [{ required: true, message: '每段时长不能为空', trigger: 'blur' }],
  limitCount: [{ required: true, message: '每段名额不能为空', trigger: 'blur' }]
}
const formRef = ref<FormInstance>()
const bookingQuestions = computed(() =>
  questions.value.filter(({ question }) => question.type === SurveyQuestionTypeEnum.BOOKING)
)
const dateRange = computed({
  get: () =>
    formData.value.startDate ? [formData.value.startDate, formData.value.endDate] : undefined,
  set: (value: string[] | null | undefined) => {
    formData.value.startDate = value?.[0] ?? ''
    formData.value.endDate = value?.[1] ?? ''
  }
})
const dayCount = computed(() => {
  const { endDate, startDate, weekdays } = formData.value
  if (!startDate || !endDate) {
    return 0
  }
  const total = dayjs(endDate).diff(dayjs(startDate), 'day') + 1
  // 整周按所选天数计算，不足一周的部分逐日判断
  let count = Math.floor(total / 7) * weekdays.length
  for (let i = 0; i < total % 7; i++) {
    if (weekdays.includes(dayjs(startDate).add(i, 'day').day() || 7)) {
      count++
    }
  }
  return count
})
const daySlots = computed(() => {
  const { breakMinutes, intervalMinutes } = formData.value
  const start = toMinutes(formData.value.startTime)
  const end = toMinutes(formData.value.endTime)
  const slots: string[] = []
  if (!intervalMinutes || end <= start) {
    return slots
  }
  for (
    let time = start;
    time + intervalMinutes <= end;
    time += intervalMinutes + (breakMinutes ?? 0)
  ) {
    slots.push(`${toTime(time)}-${toTime(time + intervalMinutes)}`)
  }
  return slots
})
const slotCount = computed(() => dayCount.value * daySlots.value.length) // 单题的时段数
const estimateText = computed(() => {
  const count = formData.value.questionKeys.length
  const text = `${dayCount.value} 天 × 每天 ${daySlots.value.length} 段`
  return count > 1
    ? `${count} 道预约题，每题 ${text} = ${slotCount.value} 个，共 ${count * slotCount.value} 个时段`
    : `${text}，共 ${slotCount.value} 个时段`
})

/** 时间转为当天的分钟数 */
function toMinutes(value: string) {
  const [hour, minute] = (value || '00:00').split(':').map(Number)
  return hour * 60 + minute
}

/** 分钟数转为时间 */
function toTime(value: number) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
}

/** 校验每日时间 */
function validateTime(_rule: unknown, _value: string, callback: (error?: Error) => void) {
  const { endTime, startTime } = formData.value
  if (!startTime || !endTime) {
    callback(new Error('每日时间不能为空'))
    return
  }
  callback(startTime < endTime ? undefined : new Error('结束时间必须晚于开始时间'))
}

/** 打开表单 */
function open(questionKey?: string) {
  resetForm()
  const question =
    bookingQuestions.value.find((item) => item.key === questionKey) ?? bookingQuestions.value[0]
  formData.value.questionKeys = question ? [question.key] : []
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 填写期间权限可能变化
  if (readonly.value) {
    message.warning('没有编辑权限，不能生成预约时段')
    return
  }
  const { questionKeys, ...data } = formData.value
  const total = { created: 0, updated: 0, skipped: 0 }
  let finishedCount = 0
  formLoading.value = true
  try {
    // 提交请求，逐题生成
    for (const questionKey of questionKeys) {
      const result = await createSurveyBookingQuotaList({
        ...data,
        questionKey,
        breakMinutes: data.breakMinutes ?? 0,
        surveyId: setting.value.surveyId
      })
      total.created += result.created
      total.updated += result.updated
      total.skipped += result.skipped
      finishedCount++
    }
    const prefix = questionKeys.length > 1 ? `已为 ${questionKeys.length} 道预约题生成：` : ''
    message.success(`${prefix}${formatTotal(total)}`)
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } catch (error) {
    if (finishedCount === 0) {
      throw error
    }
    // 部分题目已生成：刷新列表，只保留未完成的题目以便重试
    formData.value.questionKeys = questionKeys.slice(finishedCount)
    const failed = bookingQuestions.value.find((item) => item.key === questionKeys[finishedCount])
    message.warning(
      `已为 ${finishedCount} 道预约题生成：${formatTotal(total)}；「${failed?.label ?? ''}」生成失败，未完成的 ${questionKeys.length - finishedCount} 道题可修改后重试`
    )
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 格式化生成结果的数量 */
function formatTotal({ created, skipped, updated }: SurveyOptionQuotaCreateBookingListRespVO) {
  return `新增 ${created} 个，更新 ${updated} 个，跳过 ${skipped} 个`
}

/** 重置表单 */
function resetForm() {
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="生成预约时段" width="640">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="预约题" prop="questionKeys">
        <ElSelect
          v-model="formData.questionKeys"
          multiple
          collapse-tags
          collapse-tags-tooltip
          placeholder="请选择预约题"
          class="!w-full"
        >
          <ElOption
            v-for="item in bookingQuestions"
            :key="item.key"
            :label="item.label"
            :value="item.key"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="日期范围" prop="startDate">
        <ElDatePicker
          v-model="dateRange"
          type="daterange"
          value-format="YYYY-MM-DD"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem label="星期" prop="weekdays">
        <ElCheckboxGroup v-model="formData.weekdays">
          <ElCheckbox
            v-for="item in SurveyWeekdayOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElCheckboxGroup>
      </ElFormItem>
      <ElFormItem label="每日时间" prop="startTime">
        <ElTimePicker
          v-model="formData.startTime"
          format="HH:mm"
          value-format="HH:mm"
          :clearable="false"
          class="!w-130px"
        />
        <span class="mx-10px">至</span>
        <ElTimePicker
          v-model="formData.endTime"
          format="HH:mm"
          value-format="HH:mm"
          :clearable="false"
          class="!w-130px"
          @change="formRef?.validateField('startTime')"
        />
      </ElFormItem>
      <ElFormItem label="每段时长" prop="intervalMinutes">
        <ElInputNumber
          v-model="formData.intervalMinutes"
          :min="5"
          :max="720"
          :precision="0"
          controls-position="right"
          class="!w-130px"
        />
        <span class="ml-8px">分钟，间隔</span>
        <ElInputNumber
          v-model="formData.breakMinutes"
          :min="0"
          :max="720"
          :precision="0"
          :value-on-clear="0"
          controls-position="right"
          class="mx-8px !w-130px"
        />
        <span>分钟</span>
      </ElFormItem>
      <ElFormItem label="每段名额" prop="limitCount">
        <ElInputNumber
          v-model="formData.limitCount"
          :min="0"
          :max="999999"
          :precision="0"
          controls-position="right"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem label="已有时段">
        <ElCheckbox v-model="formData.updateExisting">
          用本次名额更新已有时段（不勾选则跳过）
        </ElCheckbox>
      </ElFormItem>
      <ElFormItem label="预计生成">
        <div class="w-full">
          <span :class="slotCount > MAX_SLOTS_PER_REQUEST ? 'text-[var(--el-color-danger)]' : ''">
            {{ estimateText }}
            <template v-if="slotCount > MAX_SLOTS_PER_REQUEST">
              ，每题单次最多 {{ MAX_SLOTS_PER_REQUEST }} 个，请缩短日期范围
            </template>
          </span>
          <div class="text-12px leading-20px text-[var(--el-text-color-secondary)]">
            已开始的时段不会生成，计入跳过数量；每题累计最多 {{ MAX_SLOTS_PER_QUESTION }} 个时段
          </div>
          <div
            v-if="daySlots.length > 0"
            class="max-h-72px overflow-auto text-12px leading-20px text-[var(--el-text-color-secondary)]"
          >
            {{ daySlots.join('、') }}
          </div>
        </div>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton
        type="primary"
        :disabled="formLoading || slotCount === 0 || slotCount > MAX_SLOTS_PER_REQUEST"
        @click="submitForm"
      >
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
