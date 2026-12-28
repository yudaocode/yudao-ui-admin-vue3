<!-- 问卷创建弹窗：空白、模板、AI、导入 JSON -->
<script lang="ts" setup>
import type { FormInstance, FormRules, UploadFile, UploadInstance } from 'element-plus'

import type { SurveyCreateReqVO } from '@/api/survey/survey'
import type { SurveyQuestion } from '@/api/survey/types'
import type { SurveyTemplateRespVO } from '@/api/survey/template'

import type { SurveyCreateMode, SurveyCreateOptions } from './types'

import { createSurvey, createSurveyFromTemplate, importSurveyJson } from '@/api/survey/survey'
import { createSchema } from '@/views/survey/components/schema'
import { SurveyGroupSelect } from '@/views/survey/group/components'

import SurveyCreateAi from './create-ai.vue'
import SurveyCreateTemplate from './create-template.vue'

defineOptions({ name: 'SurveyCreateForm' })

const JSON_MAX_SIZE_MB = 5
const MODES: { value: SurveyCreateMode; label: string; icon: string }[] = [
  { value: 'blank', label: '空白问卷', icon: 'ep:document-add' },
  { value: 'template', label: '选择模板', icon: 'ep:collection' },
  { value: 'ai', label: 'AI 生成', icon: 'ep:magic-stick' },
  { value: 'json', label: '导入 JSON', icon: 'ep:upload' }
]

const message = useMessage()
const { push } = useRouter()

const dialogVisible = ref(false)
const formLoading = ref(false)
const mode = ref<SurveyCreateMode>('blank')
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
const uploadRef = ref<UploadInstance>()
const template = ref<SurveyTemplateRespVO>()
const templateFixed = ref(false) // 从模板入口打开时不再展示模板选择
const questions = ref<SurveyQuestion[]>([])
const jsonFile = ref<File>()

/** 打开弹窗 */
function open(options: SurveyCreateOptions = {}) {
  resetForm()
  mode.value = options.mode ?? 'blank'
  template.value = options.template
  templateFixed.value = !!options.template
  formData.value.title = options.template?.name ?? ''
  formData.value.groupId = options.groupId || undefined
  dialogVisible.value = true
}

/** 选择模板后带入标题 */
function handleTemplateChange(value?: SurveyTemplateRespVO) {
  if (!value) {
    return
  }
  formData.value.title = value.name
  formRef.value?.clearValidate()
}

/** 选择 JSON 文件 */
function handleFileChange(uploadFile: UploadFile) {
  jsonFile.value = undefined
  const raw = uploadFile.raw
  uploadRef.value?.clearFiles()
  if (!raw) {
    return
  }
  if (!/\.json$/i.test(raw.name)) {
    message.error('仅支持 JSON 文件')
    return
  }
  if (raw.size > JSON_MAX_SIZE_MB * 1024 * 1024) {
    message.error(`文件大小不能超过 ${JSON_MAX_SIZE_MB}MB`)
    return
  }
  jsonFile.value = raw
}

/** 检查当前方式所需的内容是否已就绪 */
function validateMode(): boolean {
  if (mode.value === 'template' && !template.value) {
    message.warning('请选择模板')
    return false
  }
  if (mode.value === 'ai' && questions.value.length === 0) {
    message.warning('请先生成题目')
    return false
  }
  if (mode.value === 'json' && !jsonFile.value) {
    message.warning('请选择 JSON 文件')
    return false
  }
  return true
}

/** 按当前方式创建问卷 */
async function createByMode(): Promise<number> {
  const data = formData.value as SurveyCreateReqVO
  if (mode.value === 'json') {
    return await importSurveyJson(jsonFile.value!, data.groupId)
  }
  if (mode.value === 'template') {
    return await createSurveyFromTemplate({
      templateId: template.value!.id,
      title: data.title,
      groupId: data.groupId
    })
  }
  return await createSurvey({
    ...data,
    content: mode.value === 'ai' ? createSchema(questions.value) : undefined
  })
}

/** 提交表单 */
async function submitForm() {
  if (!validateMode()) {
    return
  }
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  let id: number
  formLoading.value = true
  try {
    // 提交请求
    id = await createByMode()
    message.success('操作成功')
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
  await push({ name: 'SurveyDetail', params: { id }, query: { tab: 'design' } })
}

/** 重置表单 */
function resetForm() {
  questions.value = []
  jsonFile.value = undefined
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开创建弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="新建问卷" width="680" destroy-on-close>
    <div v-if="!templateFixed" class="grid grid-cols-4 mb-18px gap-10px">
      <ElButton
        v-for="item in MODES"
        :key="item.value"
        class="!ml-0 !h-44px !w-full"
        :type="mode === item.value ? 'primary' : undefined"
        :plain="mode === item.value"
        :disabled="formLoading"
        @click="mode = item.value"
      >
        <Icon :icon="item.icon" class="mr-6px" />
        {{ item.label }}
      </ElButton>
    </div>
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem v-if="mode === 'template'" label="问卷模板" required>
        <span v-if="templateFixed">{{ template?.name }}</span>
        <SurveyCreateTemplate
          v-else
          v-model="template"
          @update:model-value="handleTemplateChange"
        />
      </ElFormItem>
      <ElFormItem v-show="mode === 'ai'" label="问卷需求" required>
        <SurveyCreateAi v-model="questions" />
      </ElFormItem>
      <ElFormItem v-if="mode === 'json'" label="导入文件" required>
        <template #label>
          <Tooltip
            title="导入文件"
            :message="`选择从问卷系统导出的 JSON，不超过 ${JSON_MAX_SIZE_MB}MB。密码、密钥和答卷不在导出文件中`"
          />
        </template>
        <div class="min-w-0 w-full flex items-center gap-10px">
          <ElUpload
            ref="uploadRef"
            class="flex-none"
            accept=".json"
            action="#"
            :auto-upload="false"
            :show-file-list="false"
            :on-change="handleFileChange"
          >
            <ElButton>
              <Icon icon="ep:upload" class="mr-5px" />
              选择文件
            </ElButton>
          </ElUpload>
          <span class="truncate" :title="jsonFile?.name">{{ jsonFile?.name }}</span>
        </div>
      </ElFormItem>
      <template v-if="mode !== 'json'">
        <ElFormItem label="问卷标题" prop="title">
          <ElInput
            v-model="formData.title"
            maxlength="200"
            show-word-limit
            placeholder="请输入问卷标题"
          />
        </ElFormItem>
        <template v-if="mode !== 'template'">
          <ElFormItem label="问卷说明" prop="description">
            <ElInput
              v-model="formData.description"
              type="textarea"
              :rows="2"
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
        </template>
      </template>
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
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">创建</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
