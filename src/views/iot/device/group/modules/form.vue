<!-- 设备分组新增和编辑表单 -->
<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { IotDeviceGroupSaveReqVO } from '@/api/iot/device/group'

import { createDeviceGroup, getDeviceGroup, updateDeviceGroup } from '@/api/iot/device/group'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'IoTDeviceGroupForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}设备分组`)
const formLoading = ref(false)
const defaultData: Partial<IotDeviceGroupSaveReqVO> = {
  id: undefined,
  name: undefined,
  status: undefined,
  description: undefined
}
const formData = ref<Partial<IotDeviceGroupSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<IotDeviceGroupSaveReqVO>>({
  name: [{ required: true, message: '分组名字不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '分组状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getDeviceGroup(id)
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
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as IotDeviceGroupSaveReqVO
    if (!formData.value.id) {
      await createDeviceGroup(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateDeviceGroup(data)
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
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
      <el-form-item label="分组名字" prop="name">
        <el-input v-model="formData.name" placeholder="请输入分组名字" />
      </el-form-item>
      <el-form-item label="分组状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="分组描述" prop="description">
        <el-input type="textarea" v-model="formData.description" placeholder="请输入分组描述" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
