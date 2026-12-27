<!-- 题库新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamBankSaveReqVO } from '@/api/exam/bank'

import { createBank, getBank, updateBank } from '@/api/exam/bank'
import { CommonStatusEnum, DICT_TYPE, ExamCategoryTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { ExamCategorySelect } from '@/views/exam/category/components'
import { DeptSelect } from '@/views/system/dept/components'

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
  remark: ''
}
const formData = ref<Partial<ExamBankSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<ExamBankSaveReqVO>>({
  name: [
    { required: true, message: '题库名称不能为空', trigger: 'blur' },
    { max: 100, message: '题库名称长度不能超过 100 个字符', trigger: 'blur' }
  ],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  practiceDeptIds: [{ required: true, message: '开放部门不能为空', trigger: 'change' }],
  remark: [{ max: 500, message: '备注长度不能超过 500 个字符', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const practiceAllDept = ref(true) // 刷题是否对全员开放；否则只对指定部门开放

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
    formData.value = {
      id: data.id,
      name: data.name,
      categoryId: data.categoryId,
      deptId: data.deptId,
      status: data.status,
      practiceEnabled: data.practiceEnabled,
      practiceDeptIds: data.practiceDeptIds ?? [],
      remark: data.remark
    }
    practiceAllDept.value = !(data.practiceDeptIds && data.practiceDeptIds.length > 0)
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
  // 不开放刷题或全员开放时，不保存开放部门
  if (!formData.value.practiceEnabled || practiceAllDept.value) {
    formData.value.practiceDeptIds = []
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ExamBankSaveReqVO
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
  formData.value = { ...defaultData }
  practiceAllDept.value = true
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
      label-width="80px"
    >
      <ElFormItem label="题库名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入题库名称" />
      </ElFormItem>
      <ElFormItem label="分类" prop="categoryId">
        <ExamCategorySelect
          v-if="dialogVisible"
          v-model="formData.categoryId"
          :type="ExamCategoryTypeEnum.BANK"
        />
      </ElFormItem>
      <ElFormItem label="归属部门" prop="deptId">
        <DeptSelect v-model="formData.deptId" />
        <div class="text-12px text-[var(--el-text-color-secondary)]">
          仅用于归属与筛选，不影响其他人查看题库
        </div>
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
          <ElRadioGroup v-model="practiceAllDept">
            <ElRadio :value="true">全员</ElRadio>
            <ElRadio :value="false">指定部门</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="!practiceAllDept" label="开放部门" prop="practiceDeptIds">
          <DeptSelect
            v-model="formData.practiceDeptIds"
            multiple
            placeholder="请选择部门，包含下级部门"
          />
        </ElFormItem>
        <ElFormItem>
          <div class="text-12px text-[var(--el-text-color-secondary)]">
            开启后员工可在刷题中心查看题目与答案，正式保密考库请勿开启
          </div>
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
