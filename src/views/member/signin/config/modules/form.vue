<!-- 签到规则新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MemberSignInConfigSaveReqVO } from '@/api/member/signin/config'

import { createSignInConfig, getSignInConfig, updateSignInConfig } from '@/api/member/signin/config'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}签到规则`)
const formLoading = ref(false)
const defaultData: Partial<MemberSignInConfigSaveReqVO> = {
  id: undefined,
  day: undefined,
  point: 0,
  experience: 0,
  status: CommonStatusEnum.ENABLE
}
const formData = ref<Partial<MemberSignInConfigSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<MemberSignInConfigSaveReqVO>>({
  day: [{ required: true, message: '签到天数不能空', trigger: 'blur' }],
  point: [
    { required: true, message: '奖励积分不能空', trigger: 'blur' },
    { asyncValidator: awardValidator, trigger: 'blur' }
  ],
  experience: [
    { required: true, message: '奖励经验不能空', trigger: 'blur' },
    { asyncValidator: awardValidator, trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 奖励积分与奖励经验至少配置一个 */
function awardValidator(rule: { field?: string }): Promise<void> {
  if (!formData.value.point && !formData.value.experience) {
    return Promise.reject(new Error('奖励积分与奖励经验至少配置一个'))
  }
  // 清除另一个字段的错误提示
  const otherAwardField = rule?.field === 'point' ? 'experience' : 'point'
  formRef.value?.validateField(otherAwardField, () => undefined)
  return Promise.resolve()
}

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getSignInConfig(id)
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
    const data = formData.value as MemberSignInConfigSaveReqVO
    if (!formData.value.id) {
      await createSignInConfig(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateSignInConfig(data)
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
  formData.value = { ...defaultData }
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="签到天数" prop="day">
        <ElInputNumber v-model="formData.day" :min="1" :max="7" :precision="0" />
        <ElText class="mx-1" style="margin-left: 10px" type="danger">
          只允许设置 1-7，默认签到 7 天为一个周期
        </ElText>
      </ElFormItem>
      <ElFormItem label="奖励积分" prop="point">
        <ElInputNumber v-model="formData.point" :min="0" :precision="0" />
      </ElFormItem>
      <ElFormItem label="奖励经验" prop="experience">
        <ElInputNumber v-model="formData.experience" :min="0" :precision="0" />
      </ElFormItem>
      <ElFormItem label="开启状态" prop="status">
        <ElRadioGroup v-model="formData.status">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
