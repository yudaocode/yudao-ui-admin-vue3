<!-- 字典类型新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { DictTypeSaveReqVO } from '@/api/system/dict/type'

import { createDictType, getDictType, updateDictType } from '@/api/system/dict/type'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'SystemDictTypeForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}字典类型`)
const formLoading = ref(false)
const defaultData: Partial<DictTypeSaveReqVO> = {
  name: '',
  type: '',
  status: CommonStatusEnum.ENABLE,
  remark: ''
}
const formData = ref<Partial<DictTypeSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<DictTypeSaveReqVO>>({
  name: [
    { required: true, message: '字典名称不能为空', trigger: 'blur' },
    { max: 100, message: '字典名称长度不能超过 100 个字符', trigger: 'blur' }
  ],
  type: [
    { required: true, message: '字典类型不能为空', trigger: 'blur' },
    { max: 100, message: '字典类型长度不能超过 100 个字符', trigger: 'blur' }
  ],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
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
    formData.value = await getDictType(id)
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
    const data = formData.value as DictTypeSaveReqVO
    if (data.id) {
      await updateDictType(data)
    } else {
      await createDictType(data)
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
      <ElFormItem label="字典名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入字典名称" />
      </ElFormItem>
      <ElFormItem label="字典类型" prop="type">
        <ElInput
          v-model="formData.type"
          :disabled="typeof formData.id !== 'undefined'"
          placeholder="请输入参数名称"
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
        <ElInput v-model="formData.remark" placeholder="请输入内容" type="textarea" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
