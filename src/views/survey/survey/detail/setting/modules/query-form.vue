<!-- 公开查询页新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveySettingShareQuerySaveVO, SurveySettingShareQueryVO } from '@/api/survey/survey'
import type { SurveyQuestion } from '@/api/survey/types'

import { SurveyQuestionTypeEnum, SurveyShareQueryFieldPermissionEnum } from '@/utils/constants'
import { getQuestionTypeMeta, isSmsVerified } from '@/views/survey/components/schema'
import { getPasswordError, MIN_PASSWORD_LENGTH } from '@/views/survey/utils'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyShareQueryForm' })
const props = defineProps<{
  saveItem: (data: SurveySettingShareQuerySaveVO) => Promise<void>
}>()

const MIN_UPDATE_CONDITIONS = 2 // 允许自助修改且没有查询密码时，至少需要的条件题数
const CONDITION_TYPES: string[] = [
  SurveyQuestionTypeEnum.INPUT_TEXT,
  SurveyQuestionTypeEnum.INPUT_NUMBER,
  SurveyQuestionTypeEnum.INPUT_MOBILE,
  SurveyQuestionTypeEnum.INPUT_EMAIL,
  SurveyQuestionTypeEnum.INPUT_ID_CARD,
  SurveyQuestionTypeEnum.RADIO,
  SurveyQuestionTypeEnum.IMAGE_RADIO,
  SurveyQuestionTypeEnum.BOOLEAN,
  SurveyQuestionTypeEnum.SELECT_RADIO,
  SurveyQuestionTypeEnum.DATE,
  SurveyQuestionTypeEnum.RANDOM_NUMBER
] // 答案为单个确定值，可以精确匹配
const LOCKED_TYPES: string[] = [
  SurveyQuestionTypeEnum.UPLOAD,
  SurveyQuestionTypeEnum.SIGNATURE,
  SurveyQuestionTypeEnum.FORMULA,
  SurveyQuestionTypeEnum.USER_SELECT,
  SurveyQuestionTypeEnum.DEPT_SELECT,
  SurveyQuestionTypeEnum.RANDOM_NUMBER
] // 不能由填写者在查询页修改

const message = useMessage()
const { questions, saving, setting } = useSettingContext()

const dialogVisible = ref(false)
const hasPassword = ref(false)
const clearPassword = ref(false)
const formData = ref<SurveySettingShareQuerySaveVO>(getDefaultData())
const formRules: FormRules = {
  name: [{ required: true, whitespace: true, message: '名称不能为空', trigger: 'blur' }],
  endTime: [{ validator: validateEndTime, trigger: 'change' }],
  conditionKeys: [
    { required: true, type: 'array', message: '请至少选择一道条件题', trigger: 'change' }
  ],
  password: [
    {
      validator: (_rule, value, callback) => {
        const error = clearPassword.value ? '' : getPasswordError(value)
        callback(error ? new Error(error) : undefined)
      },
      trigger: 'blur'
    }
  ],
  allowUpdate: [{ validator: validateAllowUpdate, trigger: 'change' }],
  fields: [{ validator: validateFields, trigger: 'change' }]
}
const formRef = ref<FormInstance>()
const conditionQuestions = computed(() =>
  questions.value.filter(({ question }) => CONDITION_TYPES.includes(question.type))
)

/** 表单默认值 */
function getDefaultData(): SurveySettingShareQuerySaveVO {
  return {
    name: '',
    enabled: true,
    conditionKeys: [],
    fields: {},
    allowUpdate: false
  }
}

/** 校验结束时间 */
function validateEndTime(_rule: unknown, value: number, callback: (error?: Error) => void) {
  const { startTime } = formData.value
  const invalid = value && startTime && value <= startTime
  callback(invalid ? new Error('结束时间必须晚于开始时间') : undefined)
}

/** 校验允许修改：条件太少又没有密码时，他人容易猜中条件并修改答卷；停用时不限制，启用时再校验 */
function validateAllowUpdate(_rule: unknown, value: boolean, callback: (error?: Error) => void) {
  const { conditionKeys, enabled, password } = formData.value
  const protectedByPassword = !clearPassword.value && (!!password || hasPassword.value)
  const invalid =
    value && enabled && !protectedByPassword && conditionKeys.length < MIN_UPDATE_CONDITIONS
  callback(
    invalid
      ? new Error(`允许修改时，请至少选择 ${MIN_UPDATE_CONDITIONS} 道条件题，或设置查询密码`)
      : undefined
  )
}

/** 校验展示题目 */
function validateFields(
  _rule: unknown,
  value: Record<string, number>,
  callback: (error?: Error) => void
) {
  const levels = Object.values(value)
  if (!levels.some((level) => level !== SurveyShareQueryFieldPermissionEnum.HIDDEN)) {
    callback(new Error('请至少展示一道题'))
    return
  }
  const missing =
    formData.value.allowUpdate && !levels.includes(SurveyShareQueryFieldPermissionEnum.WRITE)
  callback(missing ? new Error('允许修改时，请至少设置一道可修改的题') : undefined)
}

/** 获取不能设为可修改的原因，空串表示可以设置 */
function getLockedReason(key: string, question: SurveyQuestion) {
  if (LOCKED_TYPES.includes(question.type)) {
    return '该题型不能在查询页修改'
  }
  if (isSmsVerified(question)) {
    return '开启短信验证码校验的手机号不能在查询页修改'
  }
  return formData.value.conditionKeys.includes(key)
    ? '查询条件题不能修改，避免修改后查不到答卷'
    : ''
}

/** 批量设置展示权限 */
function handleFillFields(level: number) {
  for (const { key, question } of questions.value) {
    formData.value.fields[key] =
      level === SurveyShareQueryFieldPermissionEnum.WRITE && getLockedReason(key, question)
        ? SurveyShareQueryFieldPermissionEnum.READ
        : level
  }
}

/** 将不能修改的题从可修改退回只读，并告知用户 */
function resetLockedFields() {
  const { fields } = formData.value
  const items = questions.value.filter(
    ({ key, question }) =>
      fields[key] === SurveyShareQueryFieldPermissionEnum.WRITE && getLockedReason(key, question)
  )
  if (items.length === 0) {
    return
  }
  for (const { key } of items) {
    fields[key] = SurveyShareQueryFieldPermissionEnum.READ
  }
  const labels = items.map((item) => item.label).join('、')
  message.warning(`「${labels}」不能设为可修改，已改为只读`)
}

/** 关闭修改时，可修改的题退回只读 */
function handleAllowUpdateChange() {
  if (formData.value.allowUpdate) {
    return
  }
  for (const [key, level] of Object.entries(formData.value.fields)) {
    if (level === SurveyShareQueryFieldPermissionEnum.WRITE) {
      formData.value.fields[key] = SurveyShareQueryFieldPermissionEnum.READ
    }
  }
}

/** 打开表单 */
function open(row?: SurveySettingShareQueryVO) {
  const { hasPassword: rowHasPassword, ...data } = row ?? {
    ...getDefaultData(),
    hasPassword: false
  }
  hasPassword.value = !!rowHasPassword
  clearPassword.value = false
  // 只保留草稿中仍存在的题目
  const fields = Object.fromEntries(
    questions.value.map(({ key }) => [
      key,
      data.fields[key] ?? SurveyShareQueryFieldPermissionEnum.HIDDEN
    ])
  )
  const conditionKeys = data.conditionKeys.filter((key) => key in fields)
  formData.value = { ...data, conditionKeys, fields, password: '' }
  formRef.value?.clearValidate()
  dialogVisible.value = true
  // 旧配置可能将条件题，或之后才开启短信验证码校验的手机号设为可修改
  resetLockedFields()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const { password, ...data } = formData.value
  if (password) {
    await props.saveItem({ ...data, password })
  } else {
    await props.saveItem(clearPassword.value ? { ...data, password: '' } : data)
  }
  dialogVisible.value = false
}

/** 条件题或密码变化后，重新校验是否满足允许修改的要求 */
watch(
  () => [formData.value.conditionKeys.length, formData.value.password, clearPassword.value],
  () => {
    if (formData.value.allowUpdate) {
      formRef.value?.validateField('allowUpdate', () => undefined)
    }
  },
  { flush: 'post' }
)

/** 设置重新加载后关闭弹窗，避免用旧内容覆盖最新设置 */
watch(setting, () => {
  dialogVisible.value = false
})

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="formData.queryCode ? '编辑查询页' : '新增查询页'"
    width="760"
  >
    <ElForm
      ref="formRef"
      v-loading="saving"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="formData.name"
          maxlength="50"
          show-word-limit
          placeholder="展示在查询页顶部，如「报名结果查询」"
        />
      </ElFormItem>
      <ElFormItem label="查询条件" prop="conditionKeys">
        <ElSelect
          v-model="formData.conditionKeys"
          multiple
          filterable
          :multiple-limit="3"
          placeholder="请选择 1 至 3 道题，须全部匹配才能查到"
          no-data-text="问卷中没有可以精确匹配的题目"
          class="!w-full"
          @change="resetLockedFields"
        >
          <ElOption
            v-for="item in conditionQuestions"
            :key="item.key"
            :label="item.label"
            :value="item.key"
          />
        </ElSelect>
        <div class="text-12px leading-20px text-[var(--el-text-color-secondary)]">
          建议使用手机号、工号等不易被猜到的题目，避免他人查到答卷。条件题不能设为可修改
        </div>
      </ElFormItem>
      <ElFormItem label="查询密码" prop="password">
        <ElInput
          v-model="formData.password"
          show-password
          autocomplete="new-password"
          maxlength="32"
          :disabled="clearPassword"
          :placeholder="
            hasPassword
              ? '已设置，留空表示不修改'
              : `至少 ${MIN_PASSWORD_LENGTH} 位，留空表示不需要密码`
          "
          class="!w-320px"
        />
        <ElCheckbox
          v-if="hasPassword"
          v-model="clearPassword"
          class="ml-12px"
          @change="formRef?.clearValidate('password')"
        >
          取消密码
        </ElCheckbox>
      </ElFormItem>
      <ElFormItem label="有效期" prop="endTime">
        <ElDatePicker
          v-model="formData.startTime"
          type="datetime"
          value-format="x"
          placeholder="开始时间，不限"
          class="!w-220px"
          @change="formRef?.validateField('endTime')"
        />
        <span class="mx-10px">至</span>
        <ElDatePicker
          v-model="formData.endTime"
          type="datetime"
          value-format="x"
          placeholder="结束时间，不限"
          class="!w-220px"
        />
      </ElFormItem>
      <ElFormItem label="允许修改" prop="allowUpdate">
        <ElSwitch v-model="formData.allowUpdate" @change="handleAllowUpdateChange" />
        <span class="ml-10px text-12px text-[var(--el-text-color-secondary)]">
          查询到答卷后可以直接修改；须至少 {{ MIN_UPDATE_CONDITIONS }} 道条件题，或设置查询密码
        </span>
      </ElFormItem>
      <ElFormItem label="展示题目" prop="fields">
        <div class="w-full">
          <div class="mb-6px">
            <ElButton
              size="small"
              @click="handleFillFields(SurveyShareQueryFieldPermissionEnum.HIDDEN)"
              >全部隐藏</ElButton
            >
            <ElButton
              size="small"
              @click="handleFillFields(SurveyShareQueryFieldPermissionEnum.READ)"
              >全部只读</ElButton
            >
            <ElButton
              v-if="formData.allowUpdate"
              size="small"
              @click="handleFillFields(SurveyShareQueryFieldPermissionEnum.WRITE)"
            >
              全部可修改
            </ElButton>
          </div>
          <ElTable :data="questions" max-height="300" size="small" empty-text="问卷还没有题目">
            <ElTableColumn label="题目" min-width="240" show-overflow-tooltip>
              <template #default="{ row }">
                {{ row.label }}
                <ElTag
                  v-if="getQuestionTypeMeta(row.question.type)?.pii"
                  size="small"
                  type="warning"
                  class="ml-4px"
                >
                  敏感信息
                </ElTag>
              </template>
            </ElTableColumn>
            <ElTableColumn label="权限" width="270">
              <template #default="{ row }">
                <ElRadioGroup v-model="formData.fields[row.key]" size="small">
                  <ElRadio :value="SurveyShareQueryFieldPermissionEnum.HIDDEN">隐藏</ElRadio>
                  <ElRadio :value="SurveyShareQueryFieldPermissionEnum.READ">只读</ElRadio>
                  <ElRadio
                    :value="SurveyShareQueryFieldPermissionEnum.WRITE"
                    :disabled="!formData.allowUpdate || !!getLockedReason(row.key, row.question)"
                    :title="getLockedReason(row.key, row.question)"
                  >
                    可修改
                  </ElRadio>
                </ElRadioGroup>
              </template>
            </ElTableColumn>
          </ElTable>
        </div>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="saving" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
