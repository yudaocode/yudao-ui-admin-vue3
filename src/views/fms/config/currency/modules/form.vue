<!-- 币别新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { FmsCurrencyRespVO, FmsCurrencySaveReqVO } from '@/api/fms/config/currency'

import { createCurrency, updateCurrency } from '@/api/fms/config/currency'

defineOptions({ name: 'FmsCurrencyForm' })
const emit = defineEmits<{ success: [] }>()

/** 币别表单数据：沿用页面原有的 standard 字段 */
interface FmsCurrencyFormData extends FmsCurrencySaveReqVO {
  standard: boolean
}

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}币别`)
const formLoading = ref(false)
const standardCurrency = ref(false)
const formData = ref<FmsCurrencyFormData>({
  id: undefined,
  accountSetId: 0,
  code: '',
  name: '',
  exchangeRate: 1,
  standard: false
})
const formRules = reactive<FormRules>({
  code: [
    { required: true, message: '币别编码不能为空', trigger: 'blur' },
    {
      pattern: /^[A-Za-z][A-Za-z0-9_]*$/,
      message: '币别编码必须以字母开头，只能包含字母、数字和下划线',
      trigger: 'blur'
    }
  ],
  name: [{ required: true, message: '币别名称不能为空', trigger: 'blur' }],
  exchangeRate: [
    { required: true, message: '汇率不能为空', trigger: 'change' },
    {
      // 整数部分最多 12 位；输入框上限 999999999999.999999 在 JS 中等于 1e12，需另行排除
      validator: (_rule, value, callback) => {
        if (value == null || value < 1e12) {
          callback()
          return
        }
        callback(new Error('汇率整数部分最多 12 位'))
      },
      trigger: 'change'
    }
  ]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(_type: string, accountSetId: number, row?: FmsCurrencyRespVO) {
  dialogVisible.value = true
  resetForm(accountSetId)
  // 修改时，设置数据
  if (row) {
    formData.value = { ...row }
  }
  standardCurrency.value = Boolean(row?.standard)
  nextTick(() => formRef.value?.clearValidate())
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    formData.value.code = formData.value.code.toUpperCase()
    if (!formData.value.id) {
      await createCurrency(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateCurrency(formData.value)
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
function resetForm(accountSetId: number) {
  formData.value = {
    id: undefined,
    accountSetId,
    code: '',
    name: '',
    exchangeRate: 1,
    standard: false
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="480px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="币别编码" prop="code">
        <el-input
          v-model="formData.code"
          :disabled="standardCurrency"
          maxlength="64"
          placeholder="请输入币别编码，如 USD"
          @blur="formData.code = formData.code.toUpperCase()"
        />
      </el-form-item>
      <el-form-item label="币别名称" prop="name">
        <el-input v-model="formData.name" maxlength="255" placeholder="请输入币别名称" />
      </el-form-item>
      <el-form-item label="汇率" prop="exchangeRate">
        <el-input-number
          v-model="formData.exchangeRate"
          :disabled="standardCurrency"
          :min="0.000001"
          :max="999999999999.999999"
          :precision="6"
          :step="0.01"
          controls-position="right"
          class="!w-1/1"
        />
        <div class="text-12px leading-24px text-[var(--el-text-color-secondary)]">
          {{ standardCurrency ? '本位币汇率固定为 1' : '按 1 单位外币折算本位币填写' }}
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
