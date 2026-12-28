<!-- 角色新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { RoleSaveReqVO } from '@/api/system/role'

import { createRole, getRole, updateRole } from '@/api/system/role'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'SystemRoleForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}角色`)
const formLoading = ref(false)
const defaultData: Partial<RoleSaveReqVO> = {
  name: '',
  code: '',
  sort: undefined,
  status: CommonStatusEnum.ENABLE,
  remark: ''
}
const formData = ref<Partial<RoleSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<RoleSaveReqVO>>({
  name: [
    { required: true, message: '角色名称不能为空', trigger: 'blur' },
    { max: 30, message: '角色名称长度不能超过 30 个字符', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '角色标识不能为空', trigger: 'change' },
    { max: 100, message: '角色标识长度不能超过 100 个字符', trigger: 'change' }
  ],
  sort: [{ required: true, message: '显示顺序不能为空', trigger: 'change' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  remark: [{ max: 500, message: '备注长度不能超过 500 个字符', trigger: 'blur' }]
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
    formData.value = await getRole(id)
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
    const data = formData.value as RoleSaveReqVO
    if (data.id) {
      await updateRole(data)
    } else {
      await createRole(data)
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
      <ElFormItem label="角色名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入角色名称" />
      </ElFormItem>
      <ElFormItem label="角色标识" prop="code">
        <ElInput v-model="formData.code" placeholder="请输入角色标识" />
      </ElFormItem>
      <ElFormItem label="显示顺序" prop="sort">
        <ElInput v-model="formData.sort" placeholder="请输入显示顺序" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="formData.status" clearable placeholder="请选择状态">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model="formData.remark" placeholder="请输备注" type="textarea" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
