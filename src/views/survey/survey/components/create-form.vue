<!-- 新增问卷弹窗：空白创建 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveyCreateReqVO } from '@/api/survey/survey'

import { createSurvey } from '@/api/survey/survey'
import { SurveyGroupSelect } from '@/views/survey/group/components'

defineOptions({ name: 'SurveyCreateForm' })

const message = useMessage()
const { push } = useRouter()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<SurveyCreateReqVO> = {
  title: '',
  description: '',
  groupId: undefined,
  anonymous: false
}
const formData = ref<Partial<SurveyCreateReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<Pick<SurveyCreateReqVO, 'title'>>>({
  title: [
    { required: true, whitespace: true, message: '问卷标题不能为空', trigger: 'blur' },
    { max: 200, message: '问卷标题长度不能超过 200 个字符', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open(groupId?: number) {
  resetForm()
  formData.value.groupId = groupId
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  let id: number
  formLoading.value = true
  try {
    // 提交请求
    id = await createSurvey(formData.value as SurveyCreateReqVO)
    message.success('操作成功')
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
  await push({ name: 'SurveyDetail', params: { id }, query: { tab: 'design' } })
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开新增问卷弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="新增问卷" width="600" destroy-on-close>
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
        <ElInput
          v-model="formData.description"
          type="textarea"
          :rows="3"
          maxlength="1000"
          show-word-limit
          placeholder="请输入问卷说明"
        />
      </ElFormItem>
      <ElFormItem label="匿名收集" prop="anonymous">
        <template #label>
          <Tooltip title="匿名收集" message="开启后看不到填写者身份，有答卷后不能再修改" />
        </template>
        <ElSwitch v-model="formData.anonymous" />
      </ElFormItem>
      <ElFormItem label="所属分组" prop="groupId">
        <SurveyGroupSelect
          v-model="formData.groupId"
          clearable
          placeholder="未分组"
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
