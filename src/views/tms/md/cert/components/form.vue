<!-- 证照新增和编辑弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsCertRespVO, TmsCertSaveReqVO } from '@/api/tms/md/cert'

import { createCert, updateCert } from '@/api/tms/md/cert'
import { cloneDeep } from '@/utils'
import { DICT_TYPE, TmsCertTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'TmsCertForm' })
const props = defineProps<{
  ownerType: number // 归属类型，参见 TmsCertOwnerTypeEnum 枚举
  ownerId: number // 归属对象编号
  trailer?: boolean // 是否挂车，挂车没有保险证照
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}证照`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const longTerm = ref(false) // 是否长期有效，到期日期为空表示长期有效
const defaultData: Partial<TmsCertSaveReqVO> = { certificateType: undefined, fileUrls: [] }
const formData = ref<Partial<TmsCertSaveReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  certificateType: [{ required: true, message: '证照类型不能为空', trigger: 'change' }],
  expireDate: [{ required: true, message: '到期日期不能为空', trigger: 'change' }]
})
const typeOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.TMS_CERT_TYPE).filter((dict) => {
    const insurance =
      dict.value === TmsCertTypeEnum.VEHICLE_COMPULSORY ||
      dict.value === TmsCertTypeEnum.VEHICLE_COMMERCIAL
    return Math.floor(dict.value / 10) === props.ownerType && !(props.trailer && insurance)
  })
) // 证照类型的十位等于归属类型

/** 打开表单 */
function open(cert?: TmsCertRespVO) {
  resetForm()
  dialogVisible.value = true
  if (cert) {
    longTerm.value = !cert.expireDate
    formData.value = { ...cert, fileUrls: cert.fileUrls || [] }
    return
  }
  formData.value.ownerType = props.ownerType
  formData.value.ownerId = props.ownerId
}

/** 长期有效时清空到期日期 */
function handleLongTermChange() {
  if (longTerm.value) {
    formData.value.expireDate = undefined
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
    const data = formData.value as TmsCertSaveReqVO
    if (data.id) {
      await updateCert(data)
    } else {
      await createCert(data)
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
  longTerm.value = false
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" append-to-body width="720px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="证照类型" prop="certificateType">
            <ElSelect
              v-model="formData.certificateType"
              :disabled="!!formData.id"
              class="w-1/1"
              placeholder="请选择证照类型"
            >
              <ElOption
                v-for="dict in typeOptions"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="证号/保单号" prop="certificateNo">
            <ElInput
              v-model="formData.certificateNo"
              maxlength="64"
              placeholder="请输入证号/保单号"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="发证机关" prop="issuer">
            <ElInput v-model="formData.issuer" maxlength="128" placeholder="请输入发证机关" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="生效日期" prop="startDate">
            <ElDatePicker
              v-model="formData.startDate"
              class="!w-1/1"
              placeholder="请选择生效日期"
              type="date"
              value-format="YYYY-MM-DD"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="长期有效">
            <ElSwitch v-model="longTerm" @change="handleLongTermChange" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="!longTerm" :span="12">
          <ElFormItem label="到期日期" prop="expireDate">
            <ElDatePicker
              v-model="formData.expireDate"
              class="!w-1/1"
              placeholder="请选择到期日期"
              type="date"
              value-format="YYYY-MM-DD"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="证照附件" prop="fileUrls">
            <ImageUpload v-model="formData.fileUrls" :max-number="6" directory="tms" multiple />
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
