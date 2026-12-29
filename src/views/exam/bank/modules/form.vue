<!-- 题库新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamBankRespVO, ExamBankSaveReqVO } from '@/api/exam/bank'

import { createBank, getBank, updateBank } from '@/api/exam/bank'
import { cloneDeep } from '@/utils'
import {
  CommonStatusEnum,
  DICT_TYPE,
  ExamBankPracticeScopeEnum,
  ExamBankPracticeScopeOptions,
  ExamCategoryTypeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { ExamCategorySelect } from '@/views/exam/category/components'
import { DeptSelect } from '@/views/system/dept/components'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'ExamBankForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}题库`)
const formLoading = ref(false)
const defaultData: Partial<ExamBankSaveReqVO> = {
  name: '',
  categoryId: 0,
  deptId: undefined,
  status: CommonStatusEnum.ENABLE,
  practiceEnabled: false,
  practiceDeptIds: [],
  practiceUserIds: [],
  remark: ''
}
const formData = ref<Partial<ExamBankSaveReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules<ExamBankSaveReqVO>>({
  name: [
    { required: true, message: '题库名称不能为空', trigger: 'blur' },
    { max: 100, message: '题库名称长度不能超过 100 个字符', trigger: 'blur' }
  ],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  practiceDeptIds: [{ required: true, message: '开放部门不能为空', trigger: 'change' }],
  practiceUserIds: [{ required: true, message: '开放人员不能为空', trigger: 'change' }],
  remark: [{ max: 500, message: '备注长度不能超过 500 个字符', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const practiceScope = ref<number>(ExamBankPracticeScopeEnum.ALL) // 刷题的开放范围
const practiceMixed = ref(false) // 打开的题库是否同时指定了部门和人员
const practiceScopeOptions = computed(() =>
  ExamBankPracticeScopeOptions.filter(
    (item) => practiceMixed.value || item.value !== ExamBankPracticeScopeEnum.DEPT_AND_USER
  )
)
const practiceDeptVisible = computed(
  () =>
    practiceScope.value === ExamBankPracticeScopeEnum.DEPT ||
    practiceScope.value === ExamBankPracticeScopeEnum.DEPT_AND_USER
) // 是否需要选择开放部门
const practiceUserVisible = computed(
  () =>
    practiceScope.value === ExamBankPracticeScopeEnum.USER ||
    practiceScope.value === ExamBankPracticeScopeEnum.DEPT_AND_USER
) // 是否需要选择开放人员

/** 根据已保存的部门和人员，计算刷题的开放范围 */
function getPracticeScope(data: ExamBankRespVO) {
  const hasDept = !!data.practiceDeptIds?.length
  const hasUser = !!data.practiceUserIds?.length
  if (hasDept && hasUser) {
    return ExamBankPracticeScopeEnum.DEPT_AND_USER
  }
  if (hasDept) {
    return ExamBankPracticeScopeEnum.DEPT
  }
  return hasUser ? ExamBankPracticeScopeEnum.USER : ExamBankPracticeScopeEnum.ALL
}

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
    const data = await getBank(id)
    if (!data) {
      message.warning('题库不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = data
    practiceScope.value = getPracticeScope(data)
    practiceMixed.value = practiceScope.value === ExamBankPracticeScopeEnum.DEPT_AND_USER
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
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
    // 提交请求；只保留当前开放范围对应的部门或人员
    const { practiceEnabled, practiceDeptIds, practiceUserIds } = formData.value
    const data = {
      ...formData.value,
      practiceDeptIds: practiceEnabled && practiceDeptVisible.value ? practiceDeptIds : [],
      practiceUserIds: practiceEnabled && practiceUserVisible.value ? practiceUserIds : []
    } as ExamBankSaveReqVO
    if (data.id) {
      await updateBank(data)
    } else {
      await createBank(data)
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
  formData.value = cloneDeep(defaultData)
  practiceScope.value = ExamBankPracticeScopeEnum.ALL
  practiceMixed.value = false
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="600">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <ElFormItem label="题库名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入题库名称" />
      </ElFormItem>
      <ElFormItem label="分类" prop="categoryId">
        <ExamCategorySelect
          v-if="dialogVisible"
          v-model="formData.categoryId"
          :type="ExamCategoryTypeEnum.BANK"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem label="归属部门" prop="deptId">
        <template #label>
          <Tooltip message="仅用于归属与筛选，不影响其他人查看题库" title="归属部门" />
        </template>
        <DeptSelect v-model="formData.deptId" class="!w-full" />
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
      <ElFormItem label="开放刷题" prop="practiceEnabled">
        <ElSwitch v-model="formData.practiceEnabled" />
      </ElFormItem>
      <template v-if="formData.practiceEnabled">
        <ElFormItem label="开放范围">
          <template #label>
            <Tooltip
              message="开启后员工可在刷题中心查看题目与答案，正式保密考库请勿开启"
              title="开放范围"
            />
          </template>
          <ElRadioGroup v-model="practiceScope">
            <ElRadio v-for="item in practiceScopeOptions" :key="item.value" :value="item.value">
              {{ item.label }}
            </ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="practiceDeptVisible" label="开放部门" prop="practiceDeptIds">
          <DeptSelect
            v-model="formData.practiceDeptIds"
            class="!w-full"
            multiple
            placeholder="请选择部门，包含下级部门"
          />
        </ElFormItem>
        <ElFormItem v-if="practiceUserVisible" label="开放人员" prop="practiceUserIds">
          <UserSelect
            v-model="formData.practiceUserIds"
            class="!w-full"
            multiple
            placeholder="请选择人员"
          />
        </ElFormItem>
      </template>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model="formData.remark" placeholder="请输入备注" type="textarea" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
