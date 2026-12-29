<!-- 模板编辑表单：主题可新建并编辑样式，其余类型只改基本信息 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveyStyleConfig } from '@/api/survey/types'
import type { SurveyTemplateSaveReqVO } from '@/api/survey/template'

import {
  createSurveyTemplate,
  getSurveyTemplate,
  updateSurveyTemplate
} from '@/api/survey/template'
import { ImageUpload } from '@/components/upload'
import { cloneDeep } from '@/utils'
import { CommonStatusEnum, DICT_TYPE, SurveyTemplateTypeEnum } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { createDefaultStyle } from '@/views/survey/components/schema'
import { SurveyStyleForm } from '@/views/survey/components/style-form'

import ThemeSample from './theme-sample.vue'

defineOptions({ name: 'SurveyTemplateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => {
  // TODO @AI：字典？！
  const name = isTheme.value
    ? '主题'
    : formData.value.type === SurveyTemplateTypeEnum.SURVEY
      ? '问卷模板'
      : '常用题组'
  return `${formData.value.id ? '编辑' : '新增'}${name}`
})
const formLoading = ref(false)
const loaded = ref(false) // 编辑时须取得完整内容才能保存，避免覆盖
const defaultData: SurveyTemplateSaveReqVO = {
  type: SurveyTemplateTypeEnum.THEME,
  category: '',
  name: '',
  description: '',
  coverUrl: '',
  tags: [],
  content: createDefaultStyle(),
  status: CommonStatusEnum.ENABLE,
  sort: 0
}
const formData = ref<SurveyTemplateSaveReqVO>(cloneDeep(defaultData))
const formRules = reactive<FormRules<Omit<SurveyTemplateSaveReqVO, 'content'>>>({
  name: [{ required: true, whitespace: true, message: '名称不能为空', trigger: 'blur' }],
  category: [{ required: true, message: '分类不能为空', trigger: 'change' }],
  tags: [
    {
      validator: (_rule, value: string[], callback) => {
        const invalid = value.some((item) => item.length > 20 || item.includes(','))
        callback(invalid ? new Error('单个标签不超过 20 个字符，且不能包含英文逗号') : undefined)
      },
      trigger: 'change'
    }
  ]
})
const formRef = ref<FormInstance>()
const isTheme = computed(() => formData.value.type === SurveyTemplateTypeEnum.THEME)
const style = computed(() => formData.value.content as SurveyStyleConfig)

/** 修改主题外观 */
function handleStyleChange(patch: Partial<SurveyStyleConfig>) {
  formData.value.content = { ...style.value, ...patch }
}

/** 打开表单 */
async function open(type: number, id?: number) {
  resetForm(type)
  loaded.value = !id
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getSurveyTemplate(id)
    if (!data) {
      message.warning('模板不存在或已删除')
      dialogVisible.value = false
      // 通知列表刷新，移除已不存在的模板
      emit('success')
      return
    }
    formData.value = {
      ...data,
      coverUrl: data.coverUrl ?? '',
      content: data.content ?? createDefaultStyle()
    }
    loaded.value = !!data.content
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
    if (formData.value.id) {
      await updateSurveyTemplate(formData.value)
    } else {
      await createSurveyTemplate(formData.value)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm(type: number) {
  formData.value = { ...cloneDeep(defaultData), type }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" :width="isTheme ? 960 : 600">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="名称" prop="name">
        <ElInput v-model="formData.name" maxlength="100" show-word-limit placeholder="请输入名称" />
      </ElFormItem>
      <ElFormItem label="简介" prop="description">
        <ElInput
          v-model="formData.description"
          type="textarea"
          :rows="2"
          maxlength="500"
          show-word-limit
          placeholder="请输入简介"
        />
      </ElFormItem>
      <template v-if="formData.type === SurveyTemplateTypeEnum.SURVEY">
        <ElFormItem label="分类" prop="category">
          <ElSelect v-model="formData.category" placeholder="请选择分类">
            <ElOption
              v-for="dict in getStringDictOptions(DICT_TYPE.SURVEY_TEMPLATE_CATEGORY)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="封面" prop="coverUrl">
          <ImageUpload
            v-model="formData.coverUrl"
            height="90px"
            width="160px"
            directory="survey-template"
          />
        </ElFormItem>
      </template>
      <div v-if="isTheme && !formLoading" class="flex items-start gap-24px">
        <div class="min-w-0 flex-1">
          <SurveyStyleForm :model-value="style" theme-only @change="handleStyleChange" />
        </div>
        <ThemeSample :theme="style" />
      </div>
      <ElFormItem v-if="!isTheme" label="标签" prop="tags">
        <ElSelect
          v-model="formData.tags"
          multiple
          filterable
          allow-create
          default-first-option
          :multiple-limit="5"
          :reserve-keyword="false"
          no-data-text="输入后按回车添加"
          placeholder="输入后按回车添加，最多 5 个"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem label="排序" prop="sort">
        <ElInputNumber
          v-model="formData.sort"
          :min="0"
          :precision="0"
          :value-on-clear="0"
          controls-position="right"
          class="!w-full"
        />
      </ElFormItem>
      <ElAlert
        v-if="!isTheme"
        title="需要修改题目时，请修改来源问卷后重新保存为模板"
        type="info"
        :closable="false"
      />
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading || !loaded" @click="submitForm">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
