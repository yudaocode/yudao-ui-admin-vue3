<script setup lang="ts">
import type { OaOfficialDocReceiveRespVO } from '@/api/oa/officialdoc/receive'
import type { FormInstance, FormRules } from 'element-plus'
import {
  createOfficialDocReceive,
  getOfficialDocReceive,
  updateOfficialDocReceive
} from '@/api/oa/officialdoc/receive'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { DeptSelect } from '@/views/system/dept/components'
import { UserSelect } from '@/views/system/user/components'
import { useUserStore } from '@/store/modules/user'
import { formatDate, formatDateTime } from '@/utils/date'

defineOptions({ name: 'OaOfficialDocReceiveForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()
const userStore = useUserStore()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaOfficialDocReceiveRespVO>({
  id: undefined,
  title: '',
  documentNo: '',
  receiveType: 0,
  receiveTime: formatDateTime(new Date()),
  receiveDeptId: userStore.getUser.deptId || undefined,
  handlerUserId: undefined,
  secrecyLevel: 0,
  urgencyLevel: 0,
  instruction: '',
  result: '',
  deadlineTime: undefined,
  summary: '',
  remark: '',
  fileUrls: [],
  formalFileUrl: ''
})
const formRules = reactive<FormRules>({
  title: [{ required: true, message: '公文标题不能为空', trigger: 'blur' }],
  secrecyLevel: [{ required: true, message: '密级不能为空', trigger: 'change' }],
  urgencyLevel: [{ required: true, message: '紧急程度不能为空', trigger: 'change' }],
  receiveType: [{ required: true, message: '收文类型不能为空', trigger: 'change' }],
  receiveTime: [{ required: true, message: '收文日期不能为空', trigger: 'change' }],
  receiveDeptId: [{ required: true, message: '收文部门不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getOfficialDocReceive(id)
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
      await createOfficialDocReceive(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateOfficialDocReceive(data)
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
    id: undefined,
    title: '',
    documentNo: '',
    receiveType: 0,
    receiveTime: formatDateTime(new Date()),
    receiveDeptId: userStore.getUser.deptId || undefined,
    handlerUserId: undefined,
    secrecyLevel: 0,
    urgencyLevel: 0,
    instruction: '',
    result: '',
    deadlineTime: undefined,
    summary: '',
    remark: '',
    fileUrls: [],
    formalFileUrl: ''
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
          <ElFormItem label="收文类型" prop="receiveType">
            <ElSelect
              v-model="formData.receiveType"
              placeholder="请选择收文类型"
              class="!w-1/1"
              disabled
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_OFFICIAL_DOC_RECEIVE_TYPE)"
                :key="dict.value"
                :value="dict.value"
                :label="dict.label"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <!-- 关联发文信息 -->
        <template v-if="formData.sendId">
          <ElCol :span="12">
            <ElFormItem label="发文单位">
              <ElInput :model-value="formData.sendDeptName" disabled />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="发文日期">
              <ElInput
                :model-value="
                  formData.issueTime ? formatDate(formData.issueTime, 'YYYY-MM-DD') : ''
                "
                disabled
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="签发人">
              <ElInput :model-value="formData.signerName" disabled />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="公开类别">
              <ElSelect v-model="formData.disclosureType" disabled class="!w-1/1">
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.OA_OFFICIAL_DOC_PUBLIC_CATEGORY)"
                  :key="dict.value"
                  :value="dict.value"
                  :label="dict.label"
                />
              </ElSelect>
            </ElFormItem>
          </ElCol>
        </template>
        <ElCol :span="12">
          <ElFormItem label="来文字号" prop="documentNo">
            <ElInput v-model="formData.documentNo" placeholder="请输入来文字号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="公文标题" prop="title">
            <ElInput v-model="formData.title" placeholder="请输入公文标题" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="密级" prop="secrecyLevel">
            <ElSelect v-model="formData.secrecyLevel" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_OFFICIAL_DOC_SECRET_LEVEL)"
                :key="dict.value"
                :value="dict.value"
                :label="dict.label"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="紧急程度" prop="urgencyLevel">
            <ElSelect v-model="formData.urgencyLevel" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_OFFICIAL_DOC_URGENCY_LEVEL)"
                :key="dict.value"
                :value="dict.value"
                :label="dict.label"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="收文日期" prop="receiveTime">
            <ElDatePicker
              v-model="formData.receiveTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择收文日期"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="收文部门" prop="receiveDeptId">
            <DeptSelect
              v-model="formData.receiveDeptId"
              :disabled="!formData.sendId"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="主办人" prop="handlerUserId">
            <UserSelect v-model="formData.handlerUserId" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="领导批示" prop="instruction">
            <ElInput
              v-model="formData.instruction"
              placeholder="请输入领导批示"
              type="textarea"
              :rows="3"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="办理结果" prop="result">
            <ElInput
              v-model="formData.result"
              placeholder="请输入办理结果"
              type="textarea"
              :rows="3"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="办理期限" prop="deadlineTime">
            <ElDatePicker
              v-model="formData.deadlineTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择办理期限"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="内容摘要" prop="summary">
            <ElInput
              v-model="formData.summary"
              placeholder="请输入内容摘要"
              type="textarea"
              :rows="3"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" placeholder="请输入备注" type="textarea" :rows="3" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="附件" prop="fileUrls">
            <FileUpload
              v-model="formData.fileUrls!"
              :max-number="10"
              :disabled="!!formData.sendId"
              :show-description="!formData.sendId"
            />
          </ElFormItem>
        </ElCol>
        <!-- 正式公文 -->
        <ElCol :span="24">
          <ElFormItem label="正式公文" prop="formalFileUrl">
            <FileUpload
              v-model="formData.formalFileUrl!"
              :disabled="!!formData.sendId"
              :show-description="!formData.sendId"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">保 存</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
