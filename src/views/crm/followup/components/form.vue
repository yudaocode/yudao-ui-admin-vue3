<!-- 跟进记录新增表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmBusinessRespVO } from '@/api/crm/business'
import type { CrmContactRespVO } from '@/api/crm/contact'
import type { CrmFollowUpRecordSaveReqVO } from '@/api/crm/followup'

import { createFollowUpRecord } from '@/api/crm/followup'
import { DICT_TYPE, BizTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { BusinessListModal } from '@/views/crm/business/components'
import { ContactListModal } from '@/views/crm/contact/components'

import FollowUpRecordBusinessForm from './business-form.vue'
import FollowUpRecordContactForm from './contact-form.vue'

type FollowUpBusiness = CrmBusinessRespVO // 从商机列表选择的商机
type FollowUpContact = CrmContactRespVO // 从联系人列表选择的联系人

defineOptions({ name: 'FollowUpRecordForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref({
  bizType: undefined as number | undefined,
  bizId: undefined as number | undefined,
  type: undefined as number | undefined,
  content: undefined as string | undefined,
  picUrls: [] as string[],
  fileUrls: [] as string[],
  nextTime: undefined as Date | undefined,
  businesses: [] as FollowUpBusiness[],
  contacts: [] as FollowUpContact[]
})
const formRules = reactive<FormRules>({
  type: [{ required: true, message: '跟进类型不能为空', trigger: 'change' }],
  content: [{ required: true, message: '跟进内容不能为空', trigger: 'blur' }],
  nextTime: [{ required: true, message: '下次联系时间不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const customerId = computed(() => formData.value.bizId ?? 0) // 关联联系人、商机时按当前客户筛选
const contactTableSelectRef = ref<InstanceType<typeof ContactListModal>>()
const businessTableSelectRef = ref<InstanceType<typeof BusinessListModal>>()

/** 打开表单 */
async function open(bizType: number, bizId: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.bizType = bizType
  formData.value.bizId = bizId
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = {
      ...formData.value,
      contactIds: formData.value.contacts.map((item) => item.id),
      businessIds: formData.value.businesses.map((item) => item.id)
    } as CrmFollowUpRecordSaveReqVO
    await createFollowUpRecord(data)
    message.success(t('common.createSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 打开联系人选择弹窗 */
function handleOpenContact() {
  contactTableSelectRef.value?.open()
}

/** 添加选中的联系人 */
function handleAddContact(_contactIds: number[], newContacts: CrmContactRespVO[]) {
  newContacts.forEach((contact) => {
    if (!formData.value.contacts.some((item) => item.id === contact.id)) {
      formData.value.contacts.push(contact)
    }
  })
}

/** 打开商机选择弹窗 */
function handleOpenBusiness() {
  businessTableSelectRef.value?.open()
}

/** 添加选中的商机 */
function handleAddBusiness(_businessIds: number[], newBusinesses: CrmBusinessRespVO[]) {
  newBusinesses.forEach((business) => {
    if (!formData.value.businesses.some((item) => item.id === business.id)) {
      formData.value.businesses.push(business)
    }
  })
}

/** 重置表单 */
function resetForm() {
  formRef.value?.resetFields()
  formData.value = {
    bizId: undefined,
    bizType: undefined,
    type: undefined,
    content: undefined,
    picUrls: [],
    fileUrls: [],
    nextTime: undefined,
    businesses: [],
    contacts: []
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="添加跟进记录" width="50%">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <el-row>
        <el-col :span="12">
          <el-form-item label="跟进类型" prop="type">
            <el-select v-model="formData.type" placeholder="请选择跟进类型">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.CRM_FOLLOW_UP_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="下次联系时间" prop="nextTime">
            <el-date-picker
              v-model="formData.nextTime"
              placeholder="选择下次联系时间"
              type="date"
              value-format="x"
            />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="跟进内容" prop="content">
            <el-input v-model="formData.content" :rows="3" type="textarea" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="图片" prop="picUrls">
            <ImageUpload multiple v-model="formData.picUrls" class="min-w-80px" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="附件" prop="fileUrls">
            <FileUpload v-model="formData.fileUrls" :max-number="5" class="min-w-80px" />
          </el-form-item>
        </el-col>
        <el-col :span="24" v-if="formData.bizType == BizTypeEnum.CRM_CUSTOMER">
          <el-form-item label="关联联系人" prop="contactIds">
            <el-button @click="handleOpenContact">
              <Icon class="mr-5px" icon="ep:plus" />
              添加联系人
            </el-button>
            <FollowUpRecordContactForm :contacts="formData.contacts" />
          </el-form-item>
        </el-col>
        <el-col :span="24" v-if="formData.bizType == BizTypeEnum.CRM_CUSTOMER">
          <el-form-item label="关联商机" prop="businessIds">
            <el-button @click="handleOpenBusiness">
              <Icon class="mr-5px" icon="ep:plus" />
              添加商机
            </el-button>
            <FollowUpRecordBusinessForm :businesses="formData.businesses" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>

  <!-- 弹窗 -->
  <ContactListModal
    ref="contactTableSelectRef"
    :customer-id="customerId"
    @success="handleAddContact"
  />
  <BusinessListModal
    ref="businessTableSelectRef"
    :customer-id="customerId"
    @success="handleAddBusiness"
  />
</template>
