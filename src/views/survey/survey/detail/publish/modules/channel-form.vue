<!-- 投放渠道新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveySettingChannelVO } from '@/api/survey/survey'

import { generateRandomStr } from '@/utils'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyChannelForm' })
const props = defineProps<{
  saveItem: (data: SurveySettingChannelVO) => Promise<void>
}>()

const RESERVED_CODES = ['default', 'mail'] // 系统统计使用的渠道码

const { saving, setting } = useSettingContext()

const dialogVisible = ref(false)
const editing = ref(false)
const formData = ref<SurveySettingChannelVO>({ code: '', name: '', enabled: true })
const formRules: FormRules = {
  name: [{ required: true, whitespace: true, message: '渠道名称不能为空', trigger: 'blur' }],
  code: [
    { required: true, message: '渠道码不能为空', trigger: 'blur' },
    { validator: validateCode, trigger: 'blur' }
  ]
}
const formRef = ref<FormInstance>()

/** 校验渠道码 */
function validateCode(_rule: unknown, value: string, callback: (error?: Error) => void) {
  if (editing.value) {
    callback()
  } else if (!/^[a-z0-9_-]{2,16}$/.test(value)) {
    callback(new Error('渠道码为 2 至 16 位小写字母、数字、下划线或短横线'))
  } else if (RESERVED_CODES.includes(value)) {
    callback(new Error('该渠道码由系统保留，请更换'))
  } else if (setting.value.channels.some((item) => item.code === value)) {
    callback(new Error('渠道码已存在'))
  } else {
    callback()
  }
}

/** 打开表单 */
function open(row?: SurveySettingChannelVO) {
  editing.value = !!row
  formData.value = row
    ? { ...row }
    : { code: generateRandomStr(8).toLowerCase(), name: '', enabled: true }
  formRef.value?.clearValidate()
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  await props.saveItem(formData.value)
  dialogVisible.value = false
}

/** 设置重新加载后关闭弹窗，避免用旧内容覆盖最新设置 */
watch(setting, () => {
  dialogVisible.value = false
})

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="editing ? '编辑渠道' : '新增渠道'" width="480">
    <ElForm
      ref="formRef"
      v-loading="saving"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="渠道名称" prop="name">
        <ElInput
          v-model="formData.name"
          maxlength="30"
          show-word-limit
          placeholder="如「公众号文章」"
        />
      </ElFormItem>
      <ElFormItem label="渠道码" prop="code">
        <ElInput
          v-model="formData.code"
          :disabled="editing"
          maxlength="16"
          placeholder="请输入渠道码"
        />
        <div class="text-12px text-[var(--el-text-color-secondary)]">
          附在链接末尾用于统计，保存后不能修改
        </div>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="saving" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
