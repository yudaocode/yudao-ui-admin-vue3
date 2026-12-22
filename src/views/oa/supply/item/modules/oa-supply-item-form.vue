<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import type { OaSupplyItemRespVO } from '@/api/oa/supply/item'
import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { createSupplyItem, getSupplyItem, updateSupplyItem } from '@/api/oa/supply/item'
import { DeptSelect } from '@/views/system/dept/components'

defineOptions({ name: 'OaSupplyItemForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<Partial<OaSupplyItemRespVO>>({})
const formRules = reactive<FormRules>({
  stockQuantity: [{ required: true, message: '库存数量不能为空', trigger: 'change' }],
  minStockQuantity: [{ required: true, message: '最低库存预警不能为空', trigger: 'change' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'change' }],
  deptId: [{ required: true, message: '所属部门不能为空', trigger: 'change' }],
  name: [{ required: true, message: '物品名称不能为空', trigger: 'blur' }],
  category: [{ required: true, message: '类别不能为空', trigger: 'change' }],
  manageType: [{ required: true, message: '管理类型不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number, category?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  formData.value.category = category
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getSupplyItem(id)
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
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value
    if (!formData.value.id) {
      await createSupplyItem(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateSupplyItem(data)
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
  formData.value = {
    stockQuantity: 0,
    minStockQuantity: 0,
    status: CommonStatusEnum.ENABLE,
    sort: 0
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="900px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="所属部门" prop="deptId">
            <DeptSelect v-model="formData.deptId" class="!w-full" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="物品名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入物品名称" maxlength="128" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="物品编码" prop="no">
            <ElInput v-model="formData.no" placeholder="请输入物品编码" maxlength="64" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="类别" prop="category">
            <ElSelect v-model="formData.category" placeholder="请选择类别" class="!w-full">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_SUPPLY_CATEGORY)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="管理类型" prop="manageType">
            <ElSelect v-model="formData.manageType" placeholder="请选择管理类型" class="!w-full">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_SUPPLY_MANAGE_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="规格型号" prop="model">
            <ElInput v-model="formData.model" placeholder="请输入规格型号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="计量单位" prop="unit">
            <ElInput v-model="formData.unit" placeholder="请输入计量单位" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="参考单价" prop="referencePrice">
            <ElInputNumber
              v-model="formData.referencePrice"
              placeholder="请输入参考单价"
              :min="0"
              :precision="2"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="库存数量" prop="stockQuantity">
            <ElInputNumber
              v-model="formData.stockQuantity"
              placeholder="请输入库存数量"
              :min="0"
              :precision="0"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="最低库存预警" prop="minStockQuantity">
            <ElInputNumber
              v-model="formData.minStockQuantity"
              placeholder="请输入最低库存预警值"
              :min="0"
              :precision="0"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="物品图片" prop="picUrl">
            <ImageUpload v-model="formData.picUrl" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="状态" prop="status">
            <ElRadioGroup v-model="formData.status">
              <ElRadio :value="0">正常</ElRadio>
              <ElRadio :value="1">停用</ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="排序" prop="sort">
            <ElInputNumber
              v-model="formData.sort"
              placeholder="请输入排序"
              :precision="0"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              type="textarea"
              :rows="3"
              placeholder="请输入备注"
              maxlength="500"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
