<!-- 往来企业新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { WmsMerchantSaveReqVO } from '@/api/wms/md/merchant'

import { createMerchant, getMerchant, updateMerchant } from '@/api/wms/md/merchant'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { generateWmsCode } from '@/views/wms/utils'

defineOptions({ name: 'WmsMerchantForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}往来企业`)
const formLoading = ref(false)
const defaultData: Partial<WmsMerchantSaveReqVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  type: undefined,
  level: undefined,
  bankName: undefined,
  bankAccount: undefined,
  address: undefined,
  mobile: undefined,
  telephone: undefined,
  contact: undefined,
  email: undefined,
  remark: undefined
}
const formData = ref<Partial<WmsMerchantSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<WmsMerchantSaveReqVO>>({
  code: [{ required: true, message: '往来企业编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '往来企业名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '往来企业类型不能为空', trigger: 'change' }]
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
    formData.value = await getMerchant(id)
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
    const data = formData.value as WmsMerchantSaveReqVO
    if (formData.value.id) {
      await updateMerchant(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createMerchant(data)
      message.success(t('common.createSuccess'))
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
  <Dialog v-model="dialogVisible" :title="title" width="1000px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="往来企业编号" prop="code">
            <el-input v-model="formData.code" maxlength="20" placeholder="请输入往来企业编号">
              <template #append>
                <el-button @click="formData.code = generateWmsCode('M')">生成</el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="往来企业名称" prop="name">
            <el-input v-model="formData.name" maxlength="60" placeholder="请输入往来企业名称" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="往来企业类型" prop="type">
            <el-select v-model="formData.type" class="w-1/1" placeholder="请选择往来企业类型">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.WMS_MERCHANT_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="级别" prop="level">
            <el-input v-model="formData.level" maxlength="10" placeholder="请输入级别" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="开户行" prop="bankName">
            <el-input v-model="formData.bankName" maxlength="255" placeholder="请输入开户行" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="银行账户" prop="bankAccount">
            <el-input v-model="formData.bankAccount" maxlength="40" placeholder="请输入银行账户" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="地址" prop="address">
            <el-input v-model="formData.address" maxlength="200" placeholder="请输入地址" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系人" prop="contact">
            <el-input v-model="formData.contact" maxlength="30" placeholder="请输入联系人" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="手机号" prop="mobile">
            <el-input v-model="formData.mobile" maxlength="13" placeholder="请输入手机号" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="座机号" prop="telephone">
            <el-input v-model="formData.telephone" maxlength="13" placeholder="请输入座机号" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="Email" prop="email">
            <el-input v-model="formData.email" maxlength="50" placeholder="请输入 Email" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="备注" prop="remark">
            <el-input v-model="formData.remark" maxlength="255" placeholder="请输入备注" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
