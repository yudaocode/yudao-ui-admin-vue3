<!-- 问卷基础信息编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveyRespVO, SurveyUpdateReqVO } from '@/api/survey/survey'

import { getSurvey, updateSurvey } from '@/api/survey/survey'
import { SurveyStatusEnum } from '@/utils/constants'
import { SurveyGroupSelect } from '@/views/survey/group/components'

defineOptions({ name: 'SurveyForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const survey = ref<SurveyRespVO>()
const formData = ref<Partial<SurveyUpdateReqVO>>({})
const formRules = reactive<FormRules<SurveyUpdateReqVO>>({
  title: [
    { required: true, whitespace: true, message: '问卷标题不能为空', trigger: 'blur' },
    { max: 200, message: '问卷标题长度不能超过 200 个字符', trigger: 'blur' }
  ],
  tags: [
    {
      validator: (_rule, value: string[] | undefined, callback) => {
        if (value?.some((item) => item.length > 20 || item.includes(',') || !item.trim())) {
          callback(new Error('每个标签 1 到 20 个字符，不能包含英文逗号'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ]
})
const formRef = ref<FormInstance>()
const anonymousReason = computed(() => {
  if (!survey.value) {
    return ''
  }
  if (survey.value.anonymousLocked) {
    return '问卷已有答卷，匿名设置不能再修改'
  }
  if (survey.value.status === SurveyStatusEnum.COLLECTING) {
    return '收集中不能修改匿名设置，请先暂停收集'
  }
  return ''
})

/** 打开表单 */
async function open(id: number) {
  resetForm()
  dialogVisible.value = true
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getSurvey(id)
    survey.value = data
    formData.value = {
      id: data.id,
      title: data.title,
      description: data.description,
      groupId: data.groupId,
      anonymous: data.anonymous,
      tags: data.tags,
      draftRevision: data.draftRevision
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
    await updateSurvey(formData.value as SurveyUpdateReqVO)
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
  survey.value = undefined
  formData.value = {}
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="编辑问卷信息" width="640" destroy-on-close>
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="问卷标题" prop="title">
        <ElInput
          v-model="formData.title"
          maxlength="200"
          show-word-limit
          placeholder="请输入问卷标题"
        />
      </ElFormItem>
      <ElFormItem label="问卷说明" prop="description">
        <template v-if="survey?.version" #label>
          <Tooltip title="问卷说明" message="标题和说明在下次发布后对填写者生效" />
        </template>
        <ElInput
          v-model="formData.description"
          type="textarea"
          :rows="3"
          maxlength="1000"
          show-word-limit
          placeholder="请输入问卷说明"
        />
      </ElFormItem>
      <ElFormItem label="所属分组" prop="groupId">
        <SurveyGroupSelect
          v-model="formData.groupId"
          clearable
          placeholder="未分组"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem label="匿名收集" prop="anonymous">
        <template #label>
          <Tooltip
            title="匿名收集"
            :message="anonymousReason || '开启后看不到填写者身份，有答卷后不能再修改'"
          />
        </template>
        <ElSwitch v-model="formData.anonymous" :disabled="!!anonymousReason" />
      </ElFormItem>
      <ElFormItem label="标签" prop="tags">
        <ElSelect
          v-model="formData.tags"
          multiple
          filterable
          allow-create
          default-first-option
          :reserve-keyword="false"
          :multiple-limit="5"
          no-data-text="输入后按回车添加"
          placeholder="最多 5 个标签"
          class="!w-full"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
