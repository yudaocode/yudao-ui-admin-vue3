<script setup lang="ts">
import type { OaSealApplyRespVO } from '@/api/oa/seal/apply'
import type { FormInstance, FormRules } from 'element-plus'
import { createSealApply, getSealApply, updateSealApply } from '@/api/oa/seal/apply'
import { OaSealSelect } from '@/views/oa/seal/components'
import { DICT_TYPE, OaSealApplyType, OaSealUseMode } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'OaSealApplyForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<Partial<OaSealApplyRespVO>>({ fileUrls: [] })
const formRules = reactive<FormRules>({
  sealId: [{ required: true, message: '印章不能为空', trigger: 'change' }],
  reason: [{ required: true, message: '用印事由不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '用印类型不能为空', trigger: 'change' }],
  mode: [{ required: true, message: '用印方式不能为空', trigger: 'change' }],
  documentCount: [{ required: true, message: '文件份数不能为空', trigger: 'change' }],
  expectedUseTime: [{ required: true, message: '预计用印时间不能为空', trigger: 'change' }],
  urgent: [{ required: true, message: '是否紧急不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  formLoading.value = true
  try {
    // 修改时，设置数据
    if (id) {
      formData.value.id = id
      formData.value = await getSealApply(id)
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 保存草稿，提交审批由列表单独操作 */
async function submitForm() {
  // 1.1 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 2. 保存申请
  formLoading.value = true
  try {
    if (!formData.value.id) {
      formData.value.id = await createSealApply(formData.value)
    } else {
      await updateSealApply(formData.value)
    }
    message.success(t('common.saveSuccess'))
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
    fileUrls: [],
    type: OaSealApplyType.CONTRACT,
    mode: OaSealUseMode.ONSITE,
    documentCount: 1,
    urgent: false,
    reason: '',
    documentTitle: '',
    documentType: '',
    remark: ''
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
      label-width="120px"
    >
      <ElFormItem label="印章" prop="sealId">
        <OaSealSelect
          v-if="dialogVisible"
          v-model="formData.sealId"
          :selected-seal="
            formData.sealId != null
              ? { id: formData.sealId, no: formData.sealNo, name: formData.sealName }
              : undefined
          "
          class="!w-full"
        />
      </ElFormItem>
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="用印事由" prop="reason">
            <ElInput
              v-model="formData.reason"
              placeholder="请输入用印事由"
              type="textarea"
              :rows="2"
              maxlength="500"
              show-word-limit
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="用印类型" prop="type">
            <ElSelect v-model="formData.type" placeholder="请选择用印类型" class="!w-full">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_SEAL_APPLY_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="用印方式" prop="mode">
            <ElSelect v-model="formData.mode" placeholder="请选择用印方式" class="!w-full">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_SEAL_USE_MODE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="文件标题" prop="documentTitle">
            <ElInput
              v-model="formData.documentTitle"
              placeholder="请输入文件标题"
              maxlength="255"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="文件类型" prop="documentType">
            <ElInput v-model="formData.documentType" placeholder="请输入文件类型" maxlength="64" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="文件份数" prop="documentCount">
            <ElInputNumber
              v-model="formData.documentCount"
              :min="1"
              :precision="0"
              controls-position="right"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12" v-if="formData.type === OaSealApplyType.CONTRACT">
          <ElFormItem label="合同金额" prop="contractPrice">
            <ElInputNumber
              v-model="formData.contractPrice"
              :min="0"
              :precision="2"
              controls-position="right"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12" v-if="formData.type === OaSealApplyType.CONTRACT">
          <ElFormItem label="合同对方" prop="contractParty">
            <ElInput
              v-model="formData.contractParty"
              placeholder="请输入合同对方"
              maxlength="255"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="预计用印时间" prop="expectedUseTime">
            <ElDatePicker
              v-model="formData.expectedUseTime"
              type="datetime"
              value-format="x"
              placeholder="请选择预计用印时间"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12" v-if="formData.mode === OaSealUseMode.BORROW">
          <ElFormItem label="预计归还时间" prop="expectedReturnTime">
            <ElDatePicker
              v-model="formData.expectedReturnTime"
              type="datetime"
              value-format="x"
              placeholder="请选择预计归还时间"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="实际归还时间" prop="actualReturnTime">
            <ElDatePicker
              v-model="formData.actualReturnTime"
              type="datetime"
              value-format="x"
              placeholder="请选择实际归还时间"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="是否紧急" prop="urgent">
            <ElSwitch v-model="formData.urgent" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              placeholder="请输入备注"
              type="textarea"
              :rows="2"
              maxlength="500"
              show-word-limit
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="附件" prop="fileUrls">
        <FileUpload v-model="formData.fileUrls!" :max-number="5" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">保 存</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
