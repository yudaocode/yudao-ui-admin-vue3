<script lang="ts" setup>
import type { HrmRecruitPostRespVO } from '@/api/hrm/recruit/post'
import type { FormInstance, FormRules } from 'element-plus'
import { getIntDictOptions } from '@/utils/dict'
import {
  AGE_UNLIMITED_VALUE,
  CommonStatusEnum,
  DICT_TYPE,
  HrmEmployeeEntryStatus,
  HrmRecruitEmergencyLevel,
  HrmRecruitJobNature,
  HrmRecruitPostEducation,
  HrmRecruitSalaryUnit,
  HrmRecruitWorkTime,
  SALARY_NEGOTIABLE_UNIT_VALUE,
  SALARY_NEGOTIABLE_VALUE
} from '@/utils/constants'
import { defaultProps, handleTree } from '@/utils/tree'
import { createRecruitPost, getRecruitPost, updateRecruitPost } from '@/api/hrm/recruit/post'
import { getRecruitPostTypeList } from '@/api/hrm/recruit/post/type'
import { AreaCascader } from '@/views/system/area/components'
import { DeptSelect } from '@/views/system/dept/components'
import { HrmEmployeeSelect } from '@/views/hrm/employee/components'

defineOptions({ name: 'HrmRecruitPostForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<HrmRecruitPostRespVO>({
  id: undefined,
  postName: '',
  deptId: undefined,
  jobNature: HrmRecruitJobNature.FULL_TIME,
  areaId: undefined,
  recruitNum: undefined,
  reason: '',
  workTime: HrmRecruitWorkTime.UNLIMITED,
  educationRequire: HrmRecruitPostEducation.UNLIMITED,
  minSalary: undefined,
  maxSalary: undefined,
  salaryUnit: HrmRecruitSalaryUnit.MONTH,
  minAge: undefined,
  maxAge: undefined,
  latestEntryTime: undefined,
  ownerEmployeeId: undefined,
  interviewEmployeeIds: [],
  description: '',
  emergencyLevel: HrmRecruitEmergencyLevel.URGENT,
  postTypeId: undefined
})
const salaryNegotiable = ref(false)
const ageUnlimited = ref(false)

/** 校验薪资范围 */
function validateSalaryRange(_rule: unknown, _value: unknown, callback: (error?: Error) => void) {
  if (
    !salaryNegotiable.value &&
    formData.value.minSalary != null &&
    formData.value.maxSalary != null &&
    formData.value.minSalary > formData.value.maxSalary
  ) {
    callback(new Error('最低薪资不能大于最高薪资'))
    return
  }
  callback()
}

/** 校验年龄范围 */
function validateAgeRange(_rule: unknown, _value: unknown, callback: (error?: Error) => void) {
  if (
    !ageUnlimited.value &&
    formData.value.minAge != null &&
    formData.value.maxAge != null &&
    formData.value.minAge > formData.value.maxAge
  ) {
    callback(new Error('最小年龄不能大于最大年龄'))
    return
  }
  callback()
}

const formRules = reactive<FormRules>({
  postName: [
    { required: true, message: '职位名称不能为空', trigger: 'blur' },
    { max: 255, message: '职位名称不能超过 255 个字符', trigger: 'blur' }
  ],
  jobNature: [{ required: true, message: '工作性质不能为空', trigger: 'change' }],
  recruitNum: [{ type: 'number', min: 0, message: '招聘人数不能小于 0', trigger: 'blur' }],
  reason: [{ max: 255, message: '招聘原因不能超过 255 个字符', trigger: 'blur' }],
  minSalary: [{ validator: validateSalaryRange, trigger: ['blur', 'change'] }],
  minAge: [{ validator: validateAgeRange, trigger: ['blur', 'change'] }]
})
const formRef = ref<FormInstance>()
const postTypeTree = ref<Tree[]>([])

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = id ? '编辑招聘职位' : '新建招聘职位'
  resetForm()
  formLoading.value = true
  try {
    // 加载招聘职位类型树
    postTypeTree.value = handleTree(
      await getRecruitPostTypeList({ status: CommonStatusEnum.ENABLE })
    )
    // 修改时，设置表单数据
    if (id) {
      formData.value.id = id
      const data = await getRecruitPost(id)
      // 将后端特殊值转换为表单的“面议”和“不限”选中状态
      salaryNegotiable.value =
        data.salaryUnit === SALARY_NEGOTIABLE_UNIT_VALUE ||
        (data.minSalary === SALARY_NEGOTIABLE_VALUE && data.maxSalary === SALARY_NEGOTIABLE_VALUE)
      ageUnlimited.value =
        data.minAge === AGE_UNLIMITED_VALUE && data.maxAge === AGE_UNLIMITED_VALUE
      formData.value = {
        ...data,
        interviewEmployeeIds: data.interviewEmployeeIds ?? []
      }
      if (salaryNegotiable.value) {
        formData.value.minSalary = undefined
        formData.value.maxSalary = undefined
        formData.value.salaryUnit = HrmRecruitSalaryUnit.MONTH
      }
      if (ageUnlimited.value) {
        formData.value.minAge = undefined
        formData.value.maxAge = undefined
      }
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 切换薪资面议 */
function handleSalaryNegotiableChange() {
  formData.value.minSalary = undefined
  formData.value.maxSalary = undefined
  formRef.value?.clearValidate('minSalary')
}

/** 切换年龄不限 */
function handleAgeUnlimitedChange() {
  formData.value.minAge = undefined
  formData.value.maxAge = undefined
  formRef.value?.clearValidate('minAge')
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
    const data: HrmRecruitPostRespVO = {
      ...formData.value,
      minSalary: salaryNegotiable.value ? SALARY_NEGOTIABLE_VALUE : formData.value.minSalary,
      maxSalary: salaryNegotiable.value ? SALARY_NEGOTIABLE_VALUE : formData.value.maxSalary,
      salaryUnit: salaryNegotiable.value ? SALARY_NEGOTIABLE_UNIT_VALUE : formData.value.salaryUnit,
      minAge: ageUnlimited.value ? AGE_UNLIMITED_VALUE : formData.value.minAge,
      maxAge: ageUnlimited.value ? AGE_UNLIMITED_VALUE : formData.value.maxAge
    }
    if (!formData.value.id) {
      await createRecruitPost(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateRecruitPost(data)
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
  salaryNegotiable.value = false
  ageUnlimited.value = false
  formData.value = {
    id: undefined,
    postName: '',
    deptId: undefined,
    jobNature: HrmRecruitJobNature.FULL_TIME,
    areaId: undefined,
    recruitNum: undefined,
    reason: '',
    workTime: HrmRecruitWorkTime.UNLIMITED,
    educationRequire: HrmRecruitPostEducation.UNLIMITED,
    minSalary: undefined,
    maxSalary: undefined,
    salaryUnit: HrmRecruitSalaryUnit.MONTH,
    minAge: undefined,
    maxAge: undefined,
    latestEntryTime: undefined,
    ownerEmployeeId: undefined,
    interviewEmployeeIds: [],
    description: '',
    emergencyLevel: HrmRecruitEmergencyLevel.URGENT,
    postTypeId: undefined
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="1040">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="112px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="职位名称" prop="postName">
            <ElInput v-model="formData.postName" maxlength="255" placeholder="请输入职位名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="用人部门" prop="deptId">
            <DeptSelect v-model="formData.deptId" class="!w-1/1" placeholder="请选择用人部门" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="工作性质" prop="jobNature">
            <ElSelect
              v-model="formData.jobNature"
              class="!w-1/1"
              clearable
              placeholder="请选择工作性质"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.HRM_RECRUIT_JOB_NATURE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="工作城市" prop="areaId">
            <AreaCascader v-model="formData.areaId" class="!w-1/1" placeholder="请选择工作城市" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="招聘人数" prop="recruitNum">
            <ElInputNumber
              v-model="formData.recruitNum"
              :controls="false"
              :min="0"
              class="!w-1/1"
              placeholder="请输入招聘人数"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="招聘原因" prop="reason">
            <ElInput v-model="formData.reason" maxlength="255" placeholder="请输入招聘原因" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="工作经验" prop="workTime">
            <ElSelect
              v-model="formData.workTime"
              class="!w-1/1"
              clearable
              placeholder="请选择工作经验"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.HRM_RECRUIT_WORK_TIME)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="学历要求" prop="educationRequire">
            <ElSelect
              v-model="formData.educationRequire"
              class="!w-1/1"
              clearable
              placeholder="请选择学历要求"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.HRM_RECRUIT_POST_EDUCATION)"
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
          <ElFormItem label="薪资范围" prop="minSalary">
            <div class="w-full">
              <div class="flex w-full items-center gap-4px">
                <ElInputNumber
                  v-model="formData.minSalary"
                  :controls="false"
                  :disabled="salaryNegotiable"
                  :max="99999999.99"
                  :min="0"
                  :precision="2"
                  class="!w-0 flex-1"
                  placeholder="最低薪资"
                />
                <span class="shrink-0 text-[var(--el-text-color-secondary)]">至</span>
                <ElInputNumber
                  v-model="formData.maxSalary"
                  :controls="false"
                  :disabled="salaryNegotiable"
                  :max="99999999.99"
                  :min="0"
                  :precision="2"
                  class="!w-0 flex-1"
                  placeholder="最高薪资"
                />
                <ElSelect
                  v-model="formData.salaryUnit"
                  :disabled="salaryNegotiable"
                  class="!w-80px shrink-0"
                  placeholder="单位"
                >
                  <ElOption
                    v-for="dict in getIntDictOptions(DICT_TYPE.HRM_RECRUIT_SALARY_UNIT)"
                    :key="dict.value"
                    :label="dict.label"
                    :value="dict.value"
                  />
                </ElSelect>
                <ElCheckbox
                  v-model="salaryNegotiable"
                  class="shrink-0"
                  @change="handleSalaryNegotiableChange"
                >
                  面议
                </ElCheckbox>
              </div>
              <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
                最低薪资不能大于最高薪资；勾选“面议”后无需填写范围。
              </div>
            </div>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="最迟到岗时间" prop="latestEntryTime">
            <ElDatePicker
              v-model="formData.latestEntryTime"
              class="!w-1/1"
              placeholder="请选择时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="年龄要求" prop="minAge">
            <div class="w-full">
              <div class="flex w-full items-center gap-8px">
                <ElInputNumber
                  v-model="formData.minAge"
                  :controls="false"
                  :disabled="ageUnlimited"
                  :max="99"
                  :min="0"
                  class="!w-0 flex-1"
                  placeholder="最小年龄"
                />
                <span class="shrink-0 text-[var(--el-text-color-secondary)]">至</span>
                <ElInputNumber
                  v-model="formData.maxAge"
                  :controls="false"
                  :disabled="ageUnlimited"
                  :max="99"
                  :min="0"
                  class="!w-0 flex-1"
                  placeholder="最大年龄"
                />
                <ElCheckbox
                  v-model="ageUnlimited"
                  class="shrink-0"
                  @change="handleAgeUnlimitedChange"
                >
                  不限
                </ElCheckbox>
              </div>
              <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
                最小年龄不能大于最大年龄；勾选“不限”后无需填写范围。
              </div>
            </div>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="紧急程度" prop="emergencyLevel">
            <ElRadioGroup v-model="formData.emergencyLevel">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.HRM_RECRUIT_EMERGENCY_LEVEL)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="招聘负责人" prop="ownerEmployeeId">
            <HrmEmployeeSelect
              v-model="formData.ownerEmployeeId"
              class="!w-1/1"
              :entry-status="HrmEmployeeEntryStatus.ACTIVE"
              placeholder="请选择招聘负责人"
              title="选择招聘负责人"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="职位类型" prop="postTypeId">
            <ElTreeSelect
              v-model="formData.postTypeId"
              :data="postTypeTree"
              :props="defaultProps"
              check-strictly
              class="!w-1/1"
              clearable
              node-key="id"
              placeholder="请选择职位类型"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="面试官" prop="interviewEmployeeIds">
            <HrmEmployeeSelect
              v-model="formData.interviewEmployeeIds"
              class="!w-1/1"
              :entry-status="HrmEmployeeEntryStatus.ACTIVE"
              multiple
              placeholder="请选择面试官"
              title="选择面试官"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="职位描述" prop="description">
            <ElInput
              v-model="formData.description"
              :rows="4"
              maxlength="4000"
              placeholder="请输入职位描述"
              show-word-limit
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">保存</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
