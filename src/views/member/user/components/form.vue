<!-- 会员用户编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MemberUserUpdateReqVO } from '@/api/member/user'

import { getUser, updateUser } from '@/api/member/user'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { MemberGroupSelect } from '@/views/member/group/components'
import { MemberTagSelect } from '@/views/member/tag/components'
import { AreaCascader } from '@/views/system/area/components'

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}会员用户`)
const formLoading = ref(false)
const defaultData: Partial<MemberUserUpdateReqVO> = {
  id: undefined,
  mobile: undefined,
  email: undefined,
  status: undefined,
  nickname: undefined,
  avatar: undefined,
  name: undefined,
  sex: undefined,
  areaId: undefined,
  birthday: undefined,
  mark: undefined,
  tagIds: [],
  groupId: undefined
}
const formData = ref<Partial<MemberUserUpdateReqVO>>({ ...defaultData, tagIds: [] })
const formRules = reactive<FormRules<MemberUserUpdateReqVO>>({
  mobile: [{ required: true, message: '手机号不能为空', trigger: 'blur' }],
  nickname: [{ required: true, message: '用户昵称不能为空', trigger: 'blur' }],
  email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: ['blur', 'change'] }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const user = await getUser(id)
      if (!user) {
        message.error('会员用户不存在')
        dialogVisible.value = false
        return
      }
      formData.value = {
        ...user,
        tagIds: [],
        groupId: undefined
      }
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
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MemberUserUpdateReqVO
    if (!formData.value.id) {
      // 说明：目前暂时没有新增操作。如果自己业务需要，可以进行扩展
      // await createUser(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateUser(data)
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
  formData.value = { ...defaultData, tagIds: [] }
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
      <ElFormItem label="手机号" prop="mobile">
        <ElInput v-model="formData.mobile" placeholder="请输入手机号" />
      </ElFormItem>
      <ElFormItem label="邮箱" prop="email">
        <ElInput v-model="formData.email" maxlength="50" placeholder="请输入邮箱" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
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
      <ElFormItem label="用户昵称" prop="nickname">
        <ElInput v-model="formData.nickname" placeholder="请输入用户昵称" />
      </ElFormItem>
      <ElFormItem label="头像" prop="avatar">
        <ImageUpload v-model="formData.avatar" />
      </ElFormItem>
      <ElFormItem label="真实名字" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入真实名字" />
      </ElFormItem>
      <ElFormItem label="用户性别" prop="sex">
        <ElRadioGroup v-model="formData.sex">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="出生日期" prop="birthday">
        <ElDatePicker
          v-model="formData.birthday"
          type="date"
          value-format="x"
          placeholder="选择出生日期"
        />
      </ElFormItem>
      <ElFormItem label="所在地" prop="areaId">
        <AreaCascader v-model="formData.areaId" class="!w-1/1" placeholder="请选择所在地" />
      </ElFormItem>
      <ElFormItem label="用户标签" prop="tagIds">
        <MemberTagSelect v-model="formData.tagIds" show-add />
      </ElFormItem>
      <ElFormItem label="用户分组" prop="groupId">
        <MemberGroupSelect v-model="formData.groupId" />
      </ElFormItem>
      <ElFormItem label="会员备注" prop="mark">
        <ElInput v-model="formData.mark" type="textarea" placeholder="请输入会员备注" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
