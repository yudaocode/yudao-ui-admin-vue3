<!-- 分类新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamCategorySaveReqVO } from '@/api/exam/category'

import { createCategory, getCategory, updateCategory } from '@/api/exam/category'
import { CommonStatusEnum, DICT_TYPE, ExamCategoryTypeEnum } from '@/utils/constants'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { ExamCategorySelect } from '@/views/exam/category/components'

defineOptions({ name: 'ExamCategoryForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const typeName = computed(() => getDictLabel(DICT_TYPE.EXAM_CATEGORY_TYPE, formData.value.type))
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}${typeName.value}`)
const formLoading = ref(false)
const defaultData: Partial<ExamCategorySaveReqVO> = {
  parentId: 0,
  type: ExamCategoryTypeEnum.BANK,
  name: '',
  sort: 0,
  status: CommonStatusEnum.ENABLE,
  remark: ''
}
const formData = ref<Partial<ExamCategorySaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<ExamCategorySaveReqVO>>({
  parentId: [{ required: true, message: '上级不能为空', trigger: 'change' }],
  name: [
    { required: true, message: '名称不能为空', trigger: 'blur' },
    { max: 64, message: '名称长度不能超过 64 个字符', trigger: 'blur' }
  ],
  sort: [{ required: true, message: '显示顺序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  remark: [{ max: 255, message: '备注长度不能超过 255 个字符', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(type: number, id?: number, parentId?: number) {
  resetForm()
  formData.value.type = type
  formData.value.parentId = parentId ?? 0
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getCategory(id)
    if (!data) {
      message.warning('分类不存在或已删除')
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
    const data = formData.value as ExamCategorySaveReqVO
    if (data.id) {
      await updateCategory(data)
    } else {
      await createCategory(data)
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
      <ElFormItem label="上级" prop="parentId">
        <ExamCategorySelect
          v-if="dialogVisible"
          v-model="formData.parentId"
          :type="formData.type!"
          :disabled-id="formData.id"
          :clearable="false"
          root-name="顶级"
          placeholder="请选择上级"
        />
      </ElFormItem>
      <ElFormItem label="名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入名称" />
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
