<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmEmployeeEducationExperienceRespVO } from '@/api/hrm/employee/education-experience'
import { DICT_TYPE, HrmEmployeeTeachingMethodOptions } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import {
  createEmployeeEducationExperience,
  updateEmployeeEducationExperience
} from '@/api/hrm/employee/education-experience'

defineOptions({ name: 'HrmEmployeeEducationExperienceForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const message = useMessage() // 消息弹窗
const { t } = useI18n()

const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 表单的加载中
const formData = ref<Partial<HrmEmployeeEducationExperienceRespVO>>({}) // 表单数据
const formRules = reactive<FormRules>({
  education: [{ required: true, message: '学历不能为空', trigger: 'change' }],
  graduateSchool: [{ required: true, message: '毕业院校不能为空', trigger: 'blur' }],
  major: [{ required: true, message: '专业不能为空', trigger: 'blur' }],
  admissionTime: [
    {
      validator: (_rule, _value, callback) => {
        if (
          formData.value.admissionTime != null &&
          formData.value.graduationTime != null &&
          Number(formData.value.graduationTime) < Number(formData.value.admissionTime)
        ) {
          callback(new Error('毕业日期不能早于入学日期'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ],
  graduationTime: [
    {
      validator: (_rule, _value, callback) => {
        if (
          formData.value.admissionTime != null &&
          formData.value.graduationTime != null &&
          Number(formData.value.graduationTime) < Number(formData.value.admissionTime)
        ) {
          callback(new Error('毕业日期不能早于入学日期'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ],
  firstDegree: [{ required: true, message: '是否第一学历不能为空', trigger: 'change' }]
}) // 表单校验规则
const formRef = ref<FormInstance>() // 表单 Ref
const dialogTitle = computed(() => (formData.value.id ? '修改教育经历' : '新增教育经历')) // 弹窗的标题

/** 打开弹窗 */
function open(employeeId: number, row?: HrmEmployeeEducationExperienceRespVO) {
  dialogVisible.value = true
  resetForm()
  // 设置表单数据
  formData.value = {
    ...formData.value,
    employeeId,
    ...row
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
    if (formData.value.id) {
      await updateEmployeeEducationExperience(formData.value)
    } else {
      await createEmployeeEducationExperience(formData.value)
    }
    message.success(t('common.saveSuccess'))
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
    sort: 1,
    firstDegree: false
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="680px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="112px"
    >
      <ElFormItem label="学历" prop="education">
        <ElSelect v-model="formData.education" class="!w-1/1" clearable placeholder="请选择学历">
          <ElOption
            v-for="item in getIntDictOptions(DICT_TYPE.HRM_EMPLOYEE_EDUCATION)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="毕业院校" prop="graduateSchool">
        <ElInput v-model="formData.graduateSchool" :maxlength="255" placeholder="请输入毕业院校" />
      </ElFormItem>
      <ElFormItem label="专业" prop="major">
        <ElInput v-model="formData.major" :maxlength="255" placeholder="请输入专业" />
      </ElFormItem>
      <ElFormItem label="入学日期" prop="admissionTime">
        <ElDatePicker
          v-model="formData.admissionTime"
          class="!w-1/1"
          placeholder="请选择入学日期"
          type="date"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem label="毕业日期" prop="graduationTime">
        <ElDatePicker
          v-model="formData.graduationTime"
          class="!w-1/1"
          placeholder="请选择毕业日期"
          type="date"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem label="教学方式">
        <ElSelect
          v-model="formData.teachingMethods"
          class="!w-1/1"
          clearable
          placeholder="请选择教学方式"
        >
          <ElOption
            v-for="item in HrmEmployeeTeachingMethodOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="第一学历" prop="firstDegree">
        <ElSwitch v-model="formData.firstDegree" />
      </ElFormItem>
      <ElFormItem label="排序">
        <ElInputNumber v-model="formData.sort" :min="0" class="!w-1/1" placeholder="请输入排序" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :loading="formLoading" @click="submitForm">保存</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
