<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmRecruitCandidateRespVO } from '@/api/hrm/recruit/candidate'
import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, SystemUserSexEnum } from '@/utils/constants'
import {
  createRecruitCandidate,
  getRecruitCandidate,
  updateRecruitCandidate
} from '@/api/hrm/recruit/candidate'
import { RecruitChannelSelect } from '@/views/hrm/recruit/channel/components'
import { RecruitPostSelect } from '@/views/hrm/recruit/post/components'

defineOptions({ name: 'HrmRecruitCandidateForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<HrmRecruitCandidateRespVO>({
  id: undefined,
  name: '',
  mobile: '',
  sex: SystemUserSexEnum.MALE,
  age: undefined,
  email: '',
  postId: undefined,
  workTime: undefined,
  education: undefined,
  graduateSchool: '',
  latestWorkPlace: '',
  channelId: undefined,
  remark: '',
  resumeUrls: []
})
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '候选人姓名不能为空', trigger: 'blur' }],
  mobile: [
    { required: true, message: '手机号码不能为空', trigger: 'blur' },
    {
      pattern: /^(\+?0?\d{2,4}-?)?\d{6,11}$/,
      message: '请输入正确的手机号码',
      trigger: 'blur'
    }
  ],
  sex: [{ required: true, message: '性别不能为空', trigger: 'change' }],
  postId: [{ required: true, message: '应聘职位不能为空', trigger: 'change' }],
  education: [{ required: true, message: '学历不能为空', trigger: 'change' }],
  email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: ['blur', 'change'] }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = id ? '编辑候选人' : '新建候选人'
  resetForm()
  // 修改时，设置表单数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getRecruitCandidate(id)
      formData.value.resumeUrls ??= []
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
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createRecruitCandidate(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateRecruitCandidate(formData.value)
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
  formData.value = {
    id: undefined,
    name: '',
    mobile: '',
    sex: SystemUserSexEnum.MALE,
    age: undefined,
    email: '',
    postId: undefined,
    workTime: undefined,
    education: undefined,
    graduateSchool: '',
    latestWorkPlace: '',
    channelId: undefined,
    remark: '',
    resumeUrls: []
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="920">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="候选人姓名" prop="name">
            <ElInput v-model="formData.name" maxlength="255" placeholder="请输入候选人姓名" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="手机号码" prop="mobile">
            <ElInput v-model="formData.mobile" maxlength="18" placeholder="请输入手机号码" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="性别" prop="sex">
            <ElRadioGroup v-model="formData.sex">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX).filter(
                  (item) => item.value !== SystemUserSexEnum.UNKNOWN
                )"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="年龄" prop="age">
            <ElInputNumber
              v-model="formData.age"
              :controls="false"
              :max="99"
              :min="0"
              class="!w-1/1"
              placeholder="请输入年龄"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="邮箱" prop="email">
            <ElInput v-model="formData.email" maxlength="255" placeholder="请输入邮箱" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="应聘职位" prop="postId">
            <RecruitPostSelect
              v-model="formData.postId"
              :clearable="false"
              class="!w-1/1"
              placeholder="请选择应聘职位"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="工作年限" prop="workTime">
            <ElInputNumber
              v-model="formData.workTime"
              :controls="false"
              :max="60"
              :min="0"
              class="!w-1/1"
              placeholder="请输入工作年限"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="学历" prop="education">
            <ElSelect v-model="formData.education" class="!w-1/1" placeholder="请选择学历">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.HRM_RECRUIT_CANDIDATE_EDUCATION)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="毕业院校" prop="graduateSchool">
            <ElInput
              v-model="formData.graduateSchool"
              maxlength="255"
              placeholder="请输入毕业院校"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="最近工作单位" prop="latestWorkPlace">
            <ElInput
              v-model="formData.latestWorkPlace"
              maxlength="255"
              placeholder="请输入最近工作单位"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="招聘渠道" prop="channelId">
            <RecruitChannelSelect
              v-model="formData.channelId"
              class="!w-1/1"
              placeholder="请选择招聘渠道"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="简历附件" prop="resumeUrls">
        <FileUpload
          v-model="formData.resumeUrls"
          :max-size="20"
          :accept="['doc', 'docx', 'pdf']"
          :max-number="5"
          directory="hrm/recruit/candidate/resume"
        />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="formData.remark"
          :rows="3"
          maxlength="255"
          placeholder="请输入备注"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">保存</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
