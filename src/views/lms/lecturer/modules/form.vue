<!-- 讲师新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsLecturerSaveReqVO } from '@/api/lms/lecturer'
import type { UserSimpleRespVO } from '@/api/system/user'

import { createLecturer, getLecturer, updateLecturer } from '@/api/lms/lecturer'
import { ImageUpload } from '@/components/upload'
import { MOBILE_REGEX } from '@/utils'
import { CommonStatusEnum, DICT_TYPE, LmsLecturerTypeOptions } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'LmsLecturerForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}讲师`)
const formLoading = ref(false)
const defaultData: Partial<LmsLecturerSaveReqVO> = {
  userId: undefined,
  name: '',
  mobile: '',
  position: '',
  avatar: '',
  introduction: '',
  sort: 0,
  status: CommonStatusEnum.ENABLE
}
const formData = ref<Partial<LmsLecturerSaveReqVO>>({ ...defaultData })
const external = ref(false) // 是否外聘讲师，外聘讲师不关联后台用户；新增或清空关联账号时，靠此状态维持单选框
const formRules = computed<FormRules>(() => ({
  userId: [{ required: !external.value, message: '关联账号不能为空', trigger: 'change' }],
  name: [{ required: true, whitespace: true, message: '讲师姓名不能为空', trigger: 'blur' }],
  mobile: [{ pattern: MOBILE_REGEX, message: '请输入正确的手机号码', trigger: 'blur' }],
  sort: [{ required: true, message: '显示顺序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
}))
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getLecturer(id)
    if (!data) {
      message.error('讲师不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = data
    external.value = !data.userId
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 切换讲师类型 */
function handleExternalChange() {
  formData.value.userId = undefined
  nextTick(() => formRef.value?.clearValidate())
}

/** 选中后台用户，姓名为空时带出昵称 */
function handleUserChange(user?: UserSimpleRespVO | UserSimpleRespVO[]) {
  if (user && !Array.isArray(user) && !formData.value.name) {
    formData.value.name = user.nickname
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
      await updateLecturer(formData.value as LmsLecturerSaveReqVO)
    } else {
      await createLecturer(formData.value as LmsLecturerSaveReqVO)
    }
    message.success('操作成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  external.value = false
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="640">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      data-testid="lms-lecturer-form"
      label-width="90px"
    >
      <ElFormItem label="讲师类型">
        <ElRadioGroup v-model="external" @change="handleExternalChange">
          <ElRadio v-for="item in LmsLecturerTypeOptions" :key="item.label" :value="item.value">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem v-if="!external" key="userId" label="关联账号" prop="userId">
        <UserSelect
          v-model="formData.userId"
          class="!w-full"
          placeholder="请选择后台用户"
          @change="handleUserChange"
        />
      </ElFormItem>
      <ElFormItem key="name" label="讲师姓名" prop="name">
        <ElInput v-model="formData.name" maxlength="64" placeholder="请输入讲师姓名" />
      </ElFormItem>
      <ElFormItem label="职位或头衔" prop="position">
        <ElInput v-model="formData.position" maxlength="64" placeholder="请输入职位或头衔" />
      </ElFormItem>
      <ElFormItem label="联系电话" prop="mobile">
        <ElInput v-model="formData.mobile" maxlength="20" placeholder="请输入联系电话" />
      </ElFormItem>
      <ElFormItem label="头像" prop="avatar">
        <ImageUpload v-model="formData.avatar" height="100px" width="100px" />
      </ElFormItem>
      <ElFormItem label="讲师介绍" prop="introduction">
        <ElInput
          v-model="formData.introduction"
          :rows="4"
          maxlength="1024"
          placeholder="请输入讲师介绍"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="显示顺序" prop="sort">
        <ElInputNumber
          v-model="formData.sort"
          :min="0"
          :precision="0"
          class="!w-full"
          controls-position="right"
        />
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
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
