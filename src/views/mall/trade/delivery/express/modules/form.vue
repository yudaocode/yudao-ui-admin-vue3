<!-- 快递公司新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { DeliveryExpressSaveReqVO } from '@/api/mall/trade/delivery/express'

import {
  createDeliveryExpress,
  getDeliveryExpress,
  updateDeliveryExpress
} from '@/api/mall/trade/delivery/express'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'ExpressForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}快递公司`)
const formLoading = ref(false)
const formData = ref<Partial<DeliveryExpressSaveReqVO>>({
  id: undefined,
  code: '',
  name: '',
  logo: '',
  sort: 0,
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive<FormRules<DeliveryExpressSaveReqVO>>({
  code: [{ required: true, message: '快递编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '分类名称不能为空', trigger: 'blur' }],
  logo: [{ required: true, message: '分类图片不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '分类排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '开启状态不能为空', trigger: 'blur' }]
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
      formData.value = await getDeliveryExpress(id)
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
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value
    if (!formData.value.id) {
      await createDeliveryExpress(data as DeliveryExpressSaveReqVO)
      message.success(t('common.createSuccess'))
    } else {
      await updateDeliveryExpress(data as DeliveryExpressSaveReqVO)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    code: '',
    name: '',
    logo: '',
    sort: 0,
    status: CommonStatusEnum.ENABLE
  }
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
      label-width="120px"
      v-loading="formLoading"
    >
      <ElFormItem label="公司编码" prop="code">
        <ElInput v-model="formData.code" placeholder="请输入快递编码" />
      </ElFormItem>
      <ElFormItem label="公司名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入快递名称" />
      </ElFormItem>
      <ElFormItem label="公司 logo" prop="logo">
        <ImageUpload v-model="formData.logo" />
        <div style="font-size: 10px" class="pl-10px">推荐 180x180 图片分辨率</div>
      </ElFormItem>
      <ElFormItem label="排序" prop="sort">
        <ElInputNumber v-model="formData.sort" controls-position="right" :min="0" />
      </ElFormItem>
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
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
