<!-- 创建问卷弹窗的公共字段：标题、说明、匿名收集与所属分组 -->
<script lang="ts" setup>
// TODO @AI：为什么这个是公用组件噢？
import type { FormItemRule } from 'element-plus'

import type { SurveyCreateReqVO } from '@/api/survey/survey'

import { SurveyGroupSelect } from '@/views/survey/group/components'

type BaseField = 'anonymous' | 'description' | 'groupId' | 'title'

defineOptions({ name: 'SurveyCreateBaseFields' })

withDefaults(
  defineProps<{
    fields?: BaseField[] // 显示的字段
    descriptionRows?: number // 问卷说明的行数
  }>(),
  {
    fields: () => ['title', 'description', 'anonymous', 'groupId'],
    descriptionRows: 3
  }
)

const formData = defineModel<Partial<Pick<SurveyCreateReqVO, BaseField>>>({ required: true })

const TITLE_RULES: FormItemRule[] = [
  { required: true, whitespace: true, message: '问卷标题不能为空', trigger: 'blur' },
  { max: 200, message: '问卷标题长度不能超过 200 个字符', trigger: 'blur' }
]
</script>

<template>
  <ElFormItem v-if="fields.includes('title')" label="问卷标题" prop="title" :rules="TITLE_RULES">
    <ElInput
      v-model="formData.title"
      maxlength="200"
      show-word-limit
      placeholder="请输入问卷标题"
    />
  </ElFormItem>
  <ElFormItem v-if="fields.includes('description')" label="问卷说明" prop="description">
    <ElInput
      v-model="formData.description"
      type="textarea"
      :rows="descriptionRows"
      maxlength="1000"
      show-word-limit
      placeholder="请输入问卷说明"
    />
  </ElFormItem>
  <ElFormItem v-if="fields.includes('anonymous')" label="匿名收集" prop="anonymous">
    <template #label>
      <Tooltip title="匿名收集" message="开启后看不到填写者身份，有答卷后不能再修改" />
    </template>
    <ElSwitch v-model="formData.anonymous" />
  </ElFormItem>
  <ElFormItem v-if="fields.includes('groupId')" label="所属分组" prop="groupId">
    <SurveyGroupSelect v-model="formData.groupId" clearable placeholder="未分组" class="!w-full" />
  </ElFormItem>
</template>
