<!-- 培训计划新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsPlanSaveReqVO } from '@/api/lms/plan'

import { createPlan, getPlan, updatePlan } from '@/api/lms/plan'
import { ImageUpload } from '@/components/upload'
import { cloneDeep } from '@/utils'
import {
  DICT_TYPE,
  LmsPlanJoinModeEnum,
  LmsPlanScopeTypeEnum,
  LmsPlanStatusEnum,
  LmsPlanTrainModeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { CategorySelect } from '@/views/lms/category/components'
import { CertificateTemplateSelect } from '@/views/lms/certificate/template/components'
import { DeptSelect } from '@/views/system/dept/components'
import { PostSelect } from '@/views/system/post/components'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'LmsPlanForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}培训计划`)
const formLoading = ref(false)
const locked = ref(false) // 计划已发布，影响名单与结业判定的字段不能修改
const defaultData: Partial<LmsPlanSaveReqVO> = {
  name: '',
  categoryId: undefined,
  coverUrl: '',
  description: '',
  content: '',
  notice: '',
  trainMode: LmsPlanTrainModeEnum.ONLINE,
  startTime: undefined,
  endTime: undefined,
  joinMode: LmsPlanJoinModeEnum.ASSIGN,
  enrollEndTime: undefined,
  allowLateEnroll: true,
  maxCount: 0,
  scopeType: LmsPlanScopeTypeEnum.ALL,
  scopeIds: [],
  enforceCourseOrder: false,
  certificateTemplateId: 0,
  certificateValidDays: 0,
  ownerUserId: undefined,
  assistantUserIds: []
}
const formData = ref<Partial<LmsPlanSaveReqVO>>(cloneDeep(defaultData))
const isScoped = computed(
  () =>
    formData.value.scopeType === LmsPlanScopeTypeEnum.DEPT ||
    formData.value.scopeType === LmsPlanScopeTypeEnum.POST
)
const formRules = reactive<FormRules>({
  name: [{ required: true, whitespace: true, message: '计划名称不能为空', trigger: 'blur' }],
  trainMode: [{ required: true, message: '培训方式不能为空', trigger: 'change' }],
  startTime: [{ required: true, message: '开始时间不能为空', trigger: 'change' }],
  endTime: [
    { required: true, message: '结束时间不能为空', trigger: 'change' },
    {
      validator: (_rule, value, callback) => {
        const startTime = formData.value.startTime
        callback(
          value && startTime && value <= startTime ? new Error('结束时间需晚于开始时间') : undefined
        )
      },
      trigger: 'change'
    }
  ],
  joinMode: [{ required: true, message: '入班方式不能为空', trigger: 'change' }],
  enrollEndTime: [
    {
      validator: (_rule, value, callback) => {
        const endTime = formData.value.endTime
        callback(
          value && endTime && value > endTime ? new Error('报名截止不能晚于结束时间') : undefined
        )
      },
      trigger: 'change'
    }
  ],
  scopeType: [{ required: true, message: '人群范围不能为空', trigger: 'change' }],
  scopeIds: [
    { required: true, type: 'array', min: 1, message: '请选择部门或岗位', trigger: 'change' }
  ],
  maxCount: [{ required: true, message: '名额上限不能为空', trigger: 'blur' }],
  certificateTemplateId: [{ required: true, message: '结业证书不能为空', trigger: 'change' }],
  certificateValidDays: [{ required: true, message: '证书有效天数不能为空', trigger: 'blur' }]
})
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
    const plan = await getPlan(id)
    if (!plan) {
      message.error('培训计划不存在或已删除')
      dialogVisible.value = false
      return
    }
    locked.value = plan.status !== LmsPlanStatusEnum.DRAFT
    // 分类为 0 表示未分类，回显时置空
    formData.value = {
      ...plan,
      categoryId: plan.categoryId === 0 ? undefined : plan.categoryId,
      allowLateEnroll: plan.allowLateEnroll ?? true,
      assistantUserIds: plan.assistantUserIds ?? []
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 切换人群范围，清空已选部门或岗位 */
function handleScopeTypeChange() {
  formData.value.scopeIds = []
  formRef.value?.clearValidate('scopeIds')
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
    const data = {
      ...formData.value,
      categoryId: formData.value.categoryId ?? 0
    } as LmsPlanSaveReqVO
    if (data.id) {
      await updatePlan(data)
    } else {
      await createPlan(data)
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
  locked.value = false
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" max-height="65vh" scroll width="960">
    <ElAlert
      v-if="locked"
      :closable="false"
      class="!mb-16px"
      show-icon
      title="计划已发布，开始时间、入班方式、人群范围、解锁规则与结业证书不能修改"
      type="info"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      data-testid="lms-plan-form"
      label-width="120px"
    >
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem label="计划名称" prop="name">
            <ElInput v-model="formData.name" maxlength="100" placeholder="请输入计划名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="计划分类" prop="categoryId">
            <CategorySelect v-model="formData.categoryId" class="!w-full" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="培训方式" prop="trainMode">
            <ElSelect v-model="formData.trainMode" placeholder="请选择培训方式">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.LMS_PLAN_TRAIN_MODE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="开始时间" prop="startTime">
            <ElDatePicker
              v-model="formData.startTime"
              :disabled="locked"
              class="!w-full"
              placeholder="请选择开始时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="结束时间" prop="endTime">
            <ElDatePicker
              v-model="formData.endTime"
              class="!w-full"
              placeholder="请选择结束时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="入班方式" prop="joinMode">
            <ElSelect v-model="formData.joinMode" :disabled="locked" placeholder="请选择入班方式">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.LMS_PLAN_JOIN_MODE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol v-if="formData.joinMode !== LmsPlanJoinModeEnum.ASSIGN" :span="12">
          <ElFormItem label="报名截止" prop="enrollEndTime">
            <ElDatePicker
              v-model="formData.enrollEndTime"
              class="!w-full"
              placeholder="为空时使用结束时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="名额上限" prop="maxCount">
            <template #label>
              <Tooltip message="0 表示不限" title="名额上限" />
            </template>
            <ElInputNumber
              v-model="formData.maxCount"
              :min="0"
              :precision="0"
              class="!w-full"
              controls-position="right"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="负责人" prop="ownerUserId">
            <UserSelect
              v-model="formData.ownerUserId"
              class="!w-full"
              placeholder="为空时使用当前用户"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="协作者/助教" prop="assistantUserIds">
            <template #label>
              <Tooltip
                message="协作者可协同管理该计划下的授课考勤、作业批改与课程问答"
                title="协作者/助教"
              />
            </template>
            <UserSelect
              v-model="formData.assistantUserIds"
              class="!w-full"
              multiple
              placeholder="请选择协作者/助教（支持多选）"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="人群范围" prop="scopeType">
            <template #label>
              <Tooltip message="选择指定学员时，计划发布后在学员名单中指派" title="人群范围" />
            </template>
            <ElSelect
              v-model="formData.scopeType"
              :disabled="locked"
              placeholder="请选择人群范围"
              @change="handleScopeTypeChange"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.LMS_PLAN_SCOPE_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isScoped" :span="12">
          <ElFormItem
            :label="formData.scopeType === LmsPlanScopeTypeEnum.DEPT ? '部门' : '岗位'"
            prop="scopeIds"
          >
            <DeptSelect
              v-if="formData.scopeType === LmsPlanScopeTypeEnum.DEPT"
              v-model="formData.scopeIds"
              :disabled="locked"
              class="!w-full"
              multiple
            />
            <PostSelect
              v-else
              v-model="formData.scopeIds"
              :disabled="locked"
              class="!w-full"
              multiple
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="学习规则">
            <ElCheckbox v-model="formData.enforceCourseOrder" :disabled="locked">
              必修课按顺序解锁
            </ElCheckbox>
            <ElCheckbox
              v-if="formData.joinMode !== LmsPlanJoinModeEnum.ASSIGN"
              v-model="formData.allowLateEnroll"
              title="开启后报名截止前均可报名；关闭后到开始时间即停止自主报名，已发布的计划也可调整"
            >
              开班后允许补报名
            </ElCheckbox>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="结业证书" prop="certificateTemplateId">
            <CertificateTemplateSelect
              v-model="formData.certificateTemplateId"
              :disabled="locked"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="证书有效天数" prop="certificateValidDays">
            <template #label>
              <Tooltip message="单位：天，0 表示永久有效" title="证书有效天数" />
            </template>
            <ElInputNumber
              v-model="formData.certificateValidDays"
              :disabled="locked || !formData.certificateTemplateId"
              :min="0"
              :precision="0"
              class="!w-full"
              controls-position="right"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="计划封面" prop="coverUrl">
            <ImageUpload v-model="formData.coverUrl" height="90px" width="160px" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="计划简介" prop="description">
            <ElInput
              v-model="formData.description"
              :rows="2"
              maxlength="500"
              placeholder="请输入计划简介"
              show-word-limit
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="班务公告" prop="notice">
            <ElInput
              v-model="formData.notice"
              :rows="3"
              maxlength="5000"
              placeholder="请输入班务公告，学员在我的计划中可见"
              show-word-limit
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="图文详情" prop="content">
            <Editor v-model="formData.content" :height="300" />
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
