<script setup lang="ts">
import type { OaRegularApplyRespVO } from '@/api/oa/regular'
import type { FormInstance, FormRules } from 'element-plus'
import dayjs from 'dayjs'

import { createRegularApply, getRegularApply, updateRegularApply } from '@/api/oa/regular'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'OaRegularApplyForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗是否展示
const dialogTitle = ref('') // 弹窗标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formData = ref<Partial<OaRegularApplyRespVO>>({}) // 表单数据
const formRules = reactive<FormRules>({
  title: [{ required: true, whitespace: true, message: '标题不能为空', trigger: 'blur' }],
  urgency: [{ required: true, message: '紧急程度不能为空', trigger: 'change' }],
  startTime: [{ required: true, message: '开始时间不能为空', trigger: 'change' }],
  endTime: [{ required: true, message: '结束时间不能为空', trigger: 'change' }],
  experience: [
    { required: true, whitespace: true, message: '试用期心得不能为空', trigger: 'blur' }
  ],
  understanding: [
    { required: true, whitespace: true, message: '岗位职责理解不能为空', trigger: 'blur' }
  ],
  growth: [{ required: true, whitespace: true, message: '试用期成长不能为空', trigger: 'blur' }],
  deficiency: [{ required: true, whitespace: true, message: '目前不足不能为空', trigger: 'blur' }],
  improvement: [{ required: true, whitespace: true, message: '工作改进不能为空', trigger: 'blur' }],
  suggestion: [
    { required: true, whitespace: true, message: '产品意见建议不能为空', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>() // 表单 Ref

const days = computed(() => {
  if (!formData.value.startTime || !formData.value.endTime) {
    return undefined
  }
  const value = dayjs(Number(formData.value.endTime)).diff(
    dayjs(Number(formData.value.startTime)),
    'day',
    true
  )
  return Math.ceil(value)
}) // 按申请起止时间计算天数

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getRegularApply(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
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
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createRegularApply(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateRegularApply(formData.value)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {}
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="800px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="150px"
    >
      <ElFormItem label="标题" prop="title">
        <ElInput v-model="formData.title" placeholder="请输入标题" maxlength="255" />
      </ElFormItem>
      <ElFormItem label="紧急程度" prop="urgency">
        <ElSelect v-model="formData.urgency" placeholder="请选择紧急程度" class="!w-full">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_APPLY_URGENCY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="开始时间" prop="startTime">
        <ElDatePicker
          v-model="formData.startTime"
          type="datetime"
          value-format="x"
          placeholder="请选择开始时间"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem label="结束时间" prop="endTime">
        <ElDatePicker
          v-model="formData.endTime"
          type="datetime"
          value-format="x"
          placeholder="请选择结束时间"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem label="试用期心得" prop="experience">
        <ElInput
          v-model="formData.experience"
          maxlength="255"
          placeholder="请输入试用期心得"
          type="textarea"
          :rows="3"
        />
      </ElFormItem>
      <ElFormItem label="岗位职责理解" prop="understanding">
        <ElInput
          v-model="formData.understanding"
          maxlength="255"
          placeholder="请输入岗位职责理解"
          type="textarea"
          :rows="3"
        />
      </ElFormItem>
      <ElFormItem label="试用期成长" prop="growth">
        <ElInput
          v-model="formData.growth"
          maxlength="255"
          placeholder="请输入试用期成长"
          type="textarea"
          :rows="3"
        />
      </ElFormItem>
      <ElFormItem label="目前不足" prop="deficiency">
        <ElInput
          v-model="formData.deficiency"
          maxlength="255"
          placeholder="请输入目前不足"
          type="textarea"
          :rows="3"
        />
      </ElFormItem>
      <ElFormItem label="工作改进" prop="improvement">
        <ElInput
          v-model="formData.improvement"
          maxlength="255"
          placeholder="请输入工作改进"
          type="textarea"
          :rows="3"
        />
      </ElFormItem>
      <ElFormItem label="产品意见建议" prop="suggestion">
        <ElInput
          v-model="formData.suggestion"
          maxlength="255"
          placeholder="请输入产品意见建议"
          type="textarea"
          :rows="3"
        />
      </ElFormItem>
      <ElFormItem label="天数"><ElInput :model-value="days" disabled /></ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">保 存</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
