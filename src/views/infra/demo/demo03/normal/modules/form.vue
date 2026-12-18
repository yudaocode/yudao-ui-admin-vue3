<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { Demo03StudentNormalSaveReqVO } from '@/api/infra/demo/demo03/normal'

import {
  createDemo03Student,
  getDemo03Student,
  updateDemo03Student
} from '@/api/infra/demo/demo03/normal'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import Demo03CourseForm from './demo03-course-form.vue'
import Demo03GradeForm from './demo03-grade-form.vue'

defineOptions({ name: 'Demo03StudentForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}学生`)
const formLoading = ref(false)
const defaultData: Partial<Demo03StudentNormalSaveReqVO> = {
  name: undefined,
  sex: undefined,
  birthday: undefined,
  description: undefined
}
const formData = ref<Partial<Demo03StudentNormalSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<Demo03StudentNormalSaveReqVO>>({
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  sex: [{ required: true, message: '性别不能为空', trigger: 'blur' }],
  birthday: [{ required: true, message: '出生日期不能为空', trigger: 'blur' }],
  description: [{ required: true, message: '简介不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const subTabsName = ref('demo03Course')
const demo03CourseFormRef = ref<InstanceType<typeof Demo03CourseForm>>()
const demo03GradeFormRef = ref<InstanceType<typeof Demo03GradeForm>>()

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
    await nextTick()
    const [data] = await Promise.all([
      getDemo03Student(id),
      demo03CourseFormRef.value!.load(id),
      demo03GradeFormRef.value!.load(id)
    ])
    formData.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  if (!formRef.value || !demo03CourseFormRef.value || !demo03GradeFormRef.value) {
    return
  }
  // 校验表单
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!(await demo03CourseFormRef.value.validate())) {
    subTabsName.value = 'demo03Course'
    return
  }
  if (!(await demo03GradeFormRef.value.validate())) {
    subTabsName.value = 'demo03Grade'
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = {
      ...formData.value,
      demo03Courses: demo03CourseFormRef.value.getData(),
      demo03Grade: demo03GradeFormRef.value.getData()
    } as Demo03StudentNormalSaveReqVO
    if (data.id) {
      await updateDemo03Student(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createDemo03Student(data)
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
  formData.value = { ...defaultData }
  subTabsName.value = 'demo03Course'
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>
<template>
  <Dialog :title="title" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="名字" prop="name">
        <el-input v-model="formData.name" placeholder="请输入名字" />
      </el-form-item>
      <el-form-item label="性别" prop="sex">
        <el-radio-group v-model="formData.sex">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="出生日期" prop="birthday">
        <el-date-picker
          v-model="formData.birthday"
          type="date"
          value-format="x"
          placeholder="选择出生日期"
        />
      </el-form-item>
      <el-form-item label="简介" prop="description">
        <Editor v-model="formData.description" />
      </el-form-item>
    </el-form>
    <!-- 子表的表单 -->
    <el-tabs v-model="subTabsName">
      <el-tab-pane label="学生课程" name="demo03Course">
        <Demo03CourseForm ref="demo03CourseFormRef" />
      </el-tab-pane>
      <el-tab-pane label="学生班级" name="demo03Grade">
        <Demo03GradeForm ref="demo03GradeFormRef" />
      </el-tab-pane>
    </el-tabs>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
