<!-- 用户新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PostSimpleRespVO } from '@/api/system/post'
import type { UserSaveReqVO } from '@/api/system/user'

import { getSimpleDeptList } from '@/api/system/dept'
import { getSimplePostList } from '@/api/system/post'
import { createUser, getUser, updateUser } from '@/api/system/user'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'SystemUserForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}用户`)
const formLoading = ref(false)
const formData = ref<Partial<UserSaveReqVO>>(buildDefaultData())
const formRules = reactive<FormRules<UserSaveReqVO>>({
  username: [{ required: true, message: '用户名称不能为空', trigger: 'blur' }],
  nickname: [{ required: true, message: '用户昵称不能为空', trigger: 'blur' }],
  password: [{ required: true, message: '用户密码不能为空', trigger: 'blur' }],
  email: [
    {
      type: 'email',
      message: '请输入正确的邮箱地址',
      trigger: ['blur', 'change']
    }
  ],
  mobile: [
    {
      pattern: /^1[3-9]\d{9}$/,
      message: '请输入正确的手机号码',
      trigger: 'blur'
    }
  ]
})
const formRef = ref<FormInstance>()
const deptList = ref<Tree[]>([])
const postList = ref<PostSimpleRespVO[]>([])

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
  // 加载部门树
  deptList.value = handleTree(await getSimpleDeptList())
  // 加载岗位选项
  postList.value = await getSimplePostList()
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
      message.success(t('common.updateSuccess'))
    } else {
      await createUser(data)
      message.success(t('common.createSuccess'))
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
            <ElTreeSelect
              v-model="formData.deptId"
              :data="deptList"
              :props="defaultProps"
              check-strictly
              node-key="id"
              placeholder="请选择归属部门"
            />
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
            <ElSelect v-model="formData.postIds" multiple placeholder="请选择">
              <ElOption
                v-for="item in postList"
                :key="item.id"
                :label="item.name"
                :value="item.id!"
              />
            </ElSelect>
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
