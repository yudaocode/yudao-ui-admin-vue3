<!-- 供应商新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ErpSupplierSaveReqVO } from '@/api/erp/purchase/supplier'

import { createSupplier, getSupplier, updateSupplier } from '@/api/erp/purchase/supplier'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'SupplierForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}供应商`)
const formLoading = ref(false)
const defaultData: Partial<ErpSupplierSaveReqVO> = {
  id: undefined,
  name: undefined,
  contact: undefined,
  mobile: undefined,
  telephone: undefined,
  email: undefined,
  fax: undefined,
  remark: undefined,
  status: CommonStatusEnum.ENABLE,
  sort: undefined,
  taxNo: undefined,
  taxPercent: undefined,
  bankName: undefined,
  bankAccount: undefined,
  bankAddress: undefined
}
const formData = ref<Partial<ErpSupplierSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<ErpSupplierSaveReqVO>>({
  name: [{ required: true, message: '名称不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '开启状态不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'blur' }],
  mobile: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: ['blur', 'change'] }]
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
    formData.value = await getSupplier(id)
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
    const data = formData.value as ErpSupplierSaveReqVO
    if (!formData.value.id) {
      await createSupplier(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateSupplier(data)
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
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="联系人" prop="contact">
            <ElInput v-model="formData.contact" placeholder="请输入联系人" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="手机号码" prop="mobile">
            <ElInput v-model="formData.mobile" placeholder="请输入手机号码" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="联系电话" prop="telephone">
            <ElInput v-model="formData.telephone" placeholder="请输入联系电话" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="电子邮箱" prop="email">
            <ElInput v-model="formData.email" placeholder="请输入电子邮箱" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="传真" prop="fax">
            <ElInput v-model="formData.fax" placeholder="请输入传真" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="开启状态" prop="status">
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
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="排序" prop="sort">
            <ElInputNumber
              v-model="formData.sort"
              placeholder="请输入排序"
              class="!w-1/1"
              :precision="0"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="纳税人识别号" prop="taxNo">
            <ElInput v-model="formData.taxNo" placeholder="请输入纳税人识别号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="税率(%)" prop="taxPercent">
            <ElInputNumber
              v-model="formData.taxPercent"
              :min="0"
              :precision="2"
              placeholder="请输入税率"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="开户行" prop="bankName">
            <ElInput v-model="formData.bankName" placeholder="请输入开户行" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="开户账号" prop="bankAccount">
            <ElInput v-model="formData.bankAccount" placeholder="请输入开户账号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="开户地址" prop="bankAddress">
            <ElInput v-model="formData.bankAddress" placeholder="请输入开户地址" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput type="textarea" v-model="formData.remark" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
