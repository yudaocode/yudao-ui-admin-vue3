<!-- 产品单位新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ErpProductUnitSaveReqVO } from '@/api/erp/product/unit'

import { createProductUnit, getProductUnit, updateProductUnit } from '@/api/erp/product/unit'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'ProductUnitForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}产品单位`)
const formLoading = ref(false)
const defaultData: Partial<ErpProductUnitSaveReqVO> = {
  id: undefined,
  name: undefined,
  status: CommonStatusEnum.ENABLE
}
const formData = ref<Partial<ErpProductUnitSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<ErpProductUnitSaveReqVO>>({
  name: [{ required: true, message: '单位名字不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '单位状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getProductUnit(id)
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
    const data = formData.value as ErpProductUnitSaveReqVO
    if (!formData.value.id) {
      await createProductUnit(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateProductUnit(data)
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
      <el-form-item label="单位名字" prop="name">
        <el-input v-model="formData.name" placeholder="请输入单位名字" />
      </el-form-item>
      <el-form-item label="单位状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
