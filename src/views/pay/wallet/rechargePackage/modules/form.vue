<!-- 充值套餐新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { WalletRechargePackageUpdateReqVO } from '@/api/pay/wallet/recharge-package'

import {
  createWalletRechargePackage,
  getWalletRechargePackage,
  updateWalletRechargePackage
} from '@/api/pay/wallet/recharge-package'
import { fenToYuan, yuanToFen } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formType.value === 'update' ? '编辑' : '新增'}充值套餐`)
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 编辑
const defaultData: Partial<WalletRechargePackageUpdateReqVO> = {
  id: undefined,
  name: undefined,
  payPrice: undefined,
  bonusPrice: undefined,
  status: undefined
}
const formData = ref<Partial<WalletRechargePackageUpdateReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<WalletRechargePackageUpdateReqVO>>({
  name: [{ required: true, message: '套餐名不能为空', trigger: 'blur' }],
  payPrice: [{ required: true, message: '支付金额不能为空', trigger: 'blur' }],
  bonusPrice: [{ required: true, message: '赠送金额不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  if (!id) return
  formLoading.value = true
  try {
    formData.value = await getWalletRechargePackage(id)
    // 金额由分转为元
    formData.value.payPrice = Number(fenToYuan(formData.value.payPrice!))
    formData.value.bonusPrice = Number(fenToYuan(formData.value.bonusPrice!))
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求，金额由元转为分
    const data = {
      ...formData.value,
      payPrice: yuanToFen(formData.value.payPrice!),
      bonusPrice: yuanToFen(formData.value.bonusPrice!)
    } as WalletRechargePackageUpdateReqVO
    if (formType.value === 'create') {
      await createWalletRechargePackage(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateWalletRechargePackage(data)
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

defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="150px"
      v-loading="formLoading"
    >
      <el-form-item label="套餐名" prop="name">
        <el-input v-model="formData.name" placeholder="请输入套餐名" />
      </el-form-item>
      <el-form-item label="支付金额(元)" prop="payPrice">
        <el-input-number v-model="formData.payPrice" :min="0" :precision="2" :step="0.01" />
      </el-form-item>
      <el-form-item label="赠送金额(元)" prop="bonusPrice">
        <el-input-number v-model="formData.bonusPrice" :min="0" :precision="2" :step="0.01" />
      </el-form-item>
      <el-form-item label="开启状态" prop="status">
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
