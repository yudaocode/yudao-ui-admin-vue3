<!-- 排课新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsPlanRespVO } from '@/api/lms/plan'
import type { LmsPlanScheduleSaveReqVO } from '@/api/lms/plan/schedule'

import { createPlanSchedule, getPlanSchedule, updatePlanSchedule } from '@/api/lms/plan/schedule'
import { HTTP_URL_REGEX } from '@/utils'
import { DICT_TYPE, LmsPlanScheduleTypeEnum } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import { LecturerSelect } from '@/views/lms/lecturer/components'
import { PlanCourseSelect } from '@/views/lms/plan/components'

defineOptions({ name: 'LmsPlanScheduleForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}排课`)
const formLoading = ref(false)
const defaultData: Partial<LmsPlanScheduleSaveReqVO> = {
  planId: undefined,
  courseId: undefined,
  title: '',
  type: LmsPlanScheduleTypeEnum.OFFLINE,
  required: true,
  startTime: undefined,
  endTime: undefined,
  lecturerId: undefined,
  location: '',
  livePlatform: '',
  joinUrl: '',
  signInStartTime: undefined,
  signInEndTime: undefined,
  lateMinutes: 0
}
const formData = ref<Partial<LmsPlanScheduleSaveReqVO>>({ ...defaultData })
const formRules = computed<FormRules>(() => ({
  title: [{ required: true, whitespace: true, message: '日程标题不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '排课类型不能为空', trigger: 'change' }],
  startTime: [{ required: true, message: '开始时间不能为空', trigger: 'change' }],
  endTime: [
    { required: true, message: '结束时间不能为空', trigger: 'change' },
    {
      validator: (_rule, value, callback) => {
        const startTime = formData.value.startTime
        callback(
          value && startTime && value <= startTime ? new Error('结束时间需晚于开始时间') : undefined
        )
      },
      trigger: 'change'
    }
  ],
  location: [
    {
      required: formData.value.type === LmsPlanScheduleTypeEnum.OFFLINE,
      whitespace: true,
      message: '线下地点不能为空',
      trigger: 'blur'
    }
  ],
  joinUrl: [
    {
      required: formData.value.type === LmsPlanScheduleTypeEnum.LIVE,
      whitespace: true,
      message: '参会链接不能为空',
      trigger: 'blur'
    },
    { pattern: HTTP_URL_REGEX, message: '参会链接需以 http:// 或 https:// 开头', trigger: 'blur' }
  ],
  signInEndTime: [
    {
      validator: (_rule, value, callback) => {
        const signInStartTime = formData.value.signInStartTime
        callback(
          value && signInStartTime && value <= signInStartTime
            ? new Error('签到关闭时间需晚于签到开放时间')
            : undefined
        )
      },
      trigger: 'change'
    }
  ]
}))
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(plan: LmsPlanRespVO, id?: number) {
  resetForm()
  formData.value.planId = plan.id
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const schedule = await getPlanSchedule(id)
    if (!schedule) {
      message.error('排课不存在或已删除')
      dialogVisible.value = false
      return
    }
    // 关联课程、讲师为 0 表示无，回显时置空
    formData.value = {
      ...schedule,
      courseId: schedule.courseId === 0 ? undefined : schedule.courseId,
      lecturerId: schedule.lecturerId === 0 ? undefined : schedule.lecturerId
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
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
    const isLive = formData.value.type === LmsPlanScheduleTypeEnum.LIVE
    const data = {
      ...formData.value,
      courseId: formData.value.courseId ?? 0,
      lecturerId: formData.value.lecturerId ?? 0,
      location: isLive ? '' : formData.value.location,
      livePlatform: isLive ? (formData.value.livePlatform ?? '') : '',
      joinUrl: isLive ? formData.value.joinUrl : ''
    } as LmsPlanScheduleSaveReqVO
    if (data.id) {
      await updatePlanSchedule(data)
    } else {
      await createPlanSchedule(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" append-to-body width="800">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="130px"
    >
      <ElRow :gutter="16">
        <ElCol :span="24">
          <ElFormItem label="日程标题" prop="title">
            <ElInput v-model="formData.title" maxlength="100" placeholder="请输入日程标题" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="排课类型" prop="type">
            <ElSelect v-model="formData.type" placeholder="请选择排课类型">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.LMS_PLAN_SCHEDULE_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="必到场次" prop="required">
            <template #label>
              <Tooltip message="必到场次计入结业条件" title="必到场次" />
            </template>
            <ElSwitch v-model="formData.required" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="开始时间" prop="startTime">
            <ElDatePicker
              v-model="formData.startTime"
              class="!w-full"
              placeholder="请选择开始时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="结束时间" prop="endTime">
            <ElDatePicker
              v-model="formData.endTime"
              class="!w-full"
              placeholder="请选择结束时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="讲师" prop="lecturerId">
            <LecturerSelect v-model="formData.lecturerId" class="!w-full" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="关联课程" prop="courseId">
            <PlanCourseSelect
              v-model="formData.courseId"
              :plan-id="formData.planId"
              class="!w-full"
              placeholder="请选择关联课程"
            />
          </ElFormItem>
        </ElCol>
        <template v-if="formData.type === LmsPlanScheduleTypeEnum.LIVE">
          <ElCol :span="12">
            <ElFormItem label="直播平台" prop="livePlatform">
              <ElSelect v-model="formData.livePlatform" clearable placeholder="请选择直播平台">
                <ElOption
                  v-for="dict in getStringDictOptions(DICT_TYPE.LMS_LIVE_PLATFORM)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </ElSelect>
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="参会链接" prop="joinUrl">
              <ElInput v-model="formData.joinUrl" maxlength="1024" placeholder="请输入参会链接" />
            </ElFormItem>
          </ElCol>
        </template>
        <ElCol v-else :span="24">
          <ElFormItem label="线下地点" prop="location">
            <ElInput v-model="formData.location" maxlength="255" placeholder="请输入线下地点" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="签到开放" prop="signInStartTime">
            <template #label>
              <Tooltip message="为空时，使用开始前 30 分钟" title="签到开放" />
            </template>
            <ElDatePicker
              v-model="formData.signInStartTime"
              class="!w-full"
              placeholder="请选择签到开放时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="签到关闭" prop="signInEndTime">
            <template #label>
              <Tooltip message="为空时，使用结束时间" title="签到关闭" />
            </template>
            <ElDatePicker
              v-model="formData.signInEndTime"
              class="!w-full"
              placeholder="请选择签到关闭时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="迟到宽限" prop="lateMinutes">
            <template #label>
              <Tooltip message="单位：分钟" title="迟到宽限" />
            </template>
            <ElInputNumber
              v-model="formData.lateMinutes"
              :min="0"
              :precision="0"
              class="!w-full"
              controls-position="right"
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
