<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { UserProfileUpdateReqVO } from '@/api/system/user/profile'

import { cloneDeep, EMAIL_REGEX, MOBILE_REGEX } from '@/utils'
import { getUserProfile, updateUserProfile } from '@/api/system/user/profile'
import { useUserStore } from '@/store/modules/user'

defineOptions({ name: 'BasicInfo' })

const { t } = useI18n()
const message = useMessage() // 消息弹窗
const userStore = useUserStore()

// 定义事件
const emit = defineEmits<{
  (e: 'success'): void
}>()

// 表单校验（提示文案在校验时按当前语言取值，不刷新切换语言后同样生效）
const rules = reactive<FormRules>({
  nickname: [{ required: true, message: () => t('profile.rules.nickname'), trigger: 'blur' }],
  email: [
    { required: true, message: () => t('profile.rules.mail'), trigger: 'blur' },
    {
      pattern: EMAIL_REGEX,
      message: () => t('profile.rules.truemail'),
      trigger: ['blur', 'change']
    }
  ],
  mobile: [
    { required: true, message: () => t('profile.rules.phone'), trigger: 'blur' },
    {
      pattern: MOBILE_REGEX,
      message: () => t('profile.rules.truephone'),
      trigger: 'blur'
    }
  ]
})
// 表单数据：除可编辑字段外，保留接口返回的其它字段（如 avatar），提交时一并传回
const formData = ref<Recordable>({
  nickname: '',
  mobile: '',
  email: '',
  sex: 0
})
const formRef = ref<FormInstance>() // 表单 Ref

watch(
  () => userStore.getUser.avatar,
  (newAvatar) => {
    if (newAvatar) {
      formData.value.avatar = newAvatar
    }
  }
)

/** 提交基本资料 */
async function submit() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  const data = formData.value as UserProfileUpdateReqVO
  await updateUserProfile(data)
  message.success(t('common.updateSuccess'))
  const profile = await init()
  await userStore.setUserNicknameAction(profile.nickname)
  // 发送成功事件
  emit('success')
}

/** 加载个人资料 */
async function init() {
  const res = await getUserProfile()
  // 合并接口返回的全部字段（隔离接口对象，避免编辑时改动原数据）
  Object.assign(formData.value, cloneDeep(res))
  return res
}

/** 初始化 */
onMounted(init)
</script>

<template>
  <ElForm ref="formRef" :label-width="200" :model="formData" :rules="rules" @submit.prevent>
    <ElFormItem :label="t('profile.user.nickname')" prop="nickname">
      <ElInput
        v-model="formData.nickname"
        :placeholder="t('common.inputText') + t('profile.user.nickname')"
        clearable
      />
    </ElFormItem>
    <ElFormItem :label="t('profile.user.mobile')" prop="mobile">
      <ElInput
        v-model="formData.mobile"
        :placeholder="t('common.inputText') + t('profile.user.mobile')"
        clearable
      />
    </ElFormItem>
    <ElFormItem :label="t('profile.user.email')" prop="email">
      <ElInput
        v-model="formData.email"
        :placeholder="t('common.inputText') + t('profile.user.email')"
        clearable
      />
    </ElFormItem>
    <ElFormItem :label="t('profile.user.sex')" prop="sex">
      <ElRadioGroup v-model="formData.sex">
        <ElRadio :value="1">{{ t('profile.user.man') }}</ElRadio>
        <ElRadio :value="2">{{ t('profile.user.woman') }}</ElRadio>
      </ElRadioGroup>
    </ElFormItem>
  </ElForm>
  <div style="text-align: center">
    <ElButton type="primary" @click="submit()">{{ t('common.save') }}</ElButton>
    <ElButton type="danger" @click="init()">{{ t('common.reset') }}</ElButton>
  </div>
</template>
