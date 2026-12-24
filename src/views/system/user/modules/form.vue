<!-- 用户新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { UserSaveReqVO } from '@/api/system/user'

import { createUser, getUser, updateUser } from '@/api/system/user'
import { EMAIL_REGEX, MOBILE_REGEX } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { DeptSelect } from '@/views/system/dept/components'
import { PostSelect } from '@/views/system/post/components'

defineOptions({ name: 'SystemUserForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}用户`)
const formLoading = ref(false)
const formData = ref<Partial<UserSaveReqVO>>(buildDefaultData())
const formRules = reactive<FormRules<UserSaveReqVO>>({
  username: [
    { required: true, message: '用户名称不能为空', trigger: 'blur' },
    { min: 4, max: 30, message: '用户名称长度为 4-30 个字符', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9]+$/, message: '用户名称由数字、字母组成', trigger: 'blur' }
  ],
  nickname: [
    { required: true, message: '用户昵称不能为空', trigger: 'blur' },
    { max: 30, message: '用户昵称长度不能超过 30 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '用户密码不能为空', trigger: 'blur' },
    { min: 4, max: 16, message: '密码长度为 4-16 位', trigger: 'blur' }
  ],
  email: [
    {
      pattern: EMAIL_REGEX,
      message: '请输入正确的邮箱地址',
      trigger: ['blur', 'change']
    }
  ],
  mobile: [
    {
      pattern: MOBILE_REGEX,
      message: '请输入正确的手机号码',
      trigger: 'blur'
    }
  ]
})
const formRef = ref<FormInstance>()

/** 构建表单默认值，含数组字段，每次返回新对象 */
function buildDefaultData(): Partial<UserSaveReqVO> {
  return {
    nickname: '',
    deptId: undefined,
    mobile: '',
    email: '',
    username: '',
    password: '',
    sex: undefined,
    postIds: [],
    remark: ''
  }
}

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = await getUser(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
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
    const data = formData.value as UserSaveReqVO
    if (data.id) {
      await updateUser(data)
    } else {
      await createUser(data)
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
function resetForm() {
  formData.value = buildDefaultData()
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
      label-width="80px"
    >
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="用户昵称" prop="nickname">
            <ElInput v-model="formData.nickname" placeholder="请输入用户昵称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="归属部门" prop="deptId">
            <DeptSelect v-model="formData.deptId" :clearable="false" placeholder="请选择归属部门" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="手机号码" prop="mobile">
            <ElInput v-model="formData.mobile" maxlength="11" placeholder="请输入手机号码" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="邮箱" prop="email">
            <ElInput v-model="formData.email" maxlength="50" placeholder="请输入邮箱" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem v-if="formData.id === undefined" label="用户名称" prop="username">
            <ElInput v-model="formData.username" placeholder="请输入用户名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem v-if="formData.id === undefined" label="用户密码" prop="password">
            <ElInput
              v-model="formData.password"
              placeholder="请输入用户密码"
              show-password
              type="password"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="用户性别">
            <ElSelect v-model="formData.sex" placeholder="请选择">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="岗位">
            <PostSelect v-model="formData.postIds" multiple placeholder="请选择" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="备注">
            <ElInput v-model="formData.remark" placeholder="请输入内容" type="textarea" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
