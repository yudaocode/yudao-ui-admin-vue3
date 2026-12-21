<!-- 仓库新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ErpWarehouseSaveReqVO } from '@/api/erp/stock/warehouse'

import { createWarehouse, getWarehouse, updateWarehouse } from '@/api/erp/stock/warehouse'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'WarehouseForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}仓库`)
const formLoading = ref(false)
const defaultData: Partial<ErpWarehouseSaveReqVO> = {
  id: undefined,
  name: undefined,
  address: undefined,
  sort: undefined,
  remark: undefined,
  principal: undefined,
  warehousePrice: undefined,
  truckagePrice: undefined,
  status: CommonStatusEnum.ENABLE
}
const formData = ref<Partial<ErpWarehouseSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<ErpWarehouseSaveReqVO>>({
  name: [{ required: true, message: '仓库名称不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '开启状态不能为空', trigger: 'blur' }]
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
    formData.value = await getWarehouse(id)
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
    const data = formData.value as ErpWarehouseSaveReqVO
    if (!formData.value.id) {
      await createWarehouse(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateWarehouse(data)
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
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <ElFormItem label="仓库名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入仓库名称" />
      </ElFormItem>
      <ElFormItem label="仓库地址" prop="address">
        <ElInput v-model="formData.address" placeholder="请输入仓库地址" />
      </ElFormItem>
      <ElFormItem label="仓库状态" prop="status">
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
      <ElFormItem label="仓储费" prop="warehousePrice">
        <ElInputNumber
          v-model="formData.warehousePrice"
          placeholder="请输入仓储费，单位：元/天/KG"
          :min="0"
          :precision="2"
          class="!w-1/1"
        />
      </ElFormItem>
      <ElFormItem label="搬运费" prop="truckagePrice">
        <ElInputNumber
          v-model="formData.truckagePrice"
          placeholder="请输入搬运费，单位：元"
          :min="0"
          :precision="2"
          class="!w-1/1"
        />
      </ElFormItem>
      <ElFormItem label="负责人" prop="principal">
        <ElInput v-model="formData.principal" placeholder="请输入负责人" />
      </ElFormItem>
      <ElFormItem label="排序" prop="sort">
        <ElInputNumber
          v-model="formData.sort"
          placeholder="请输入排序"
          :precision="0"
          class="!w-1/1"
        />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput type="textarea" v-model="formData.remark" placeholder="请输入备注" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
