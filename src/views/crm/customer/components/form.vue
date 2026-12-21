<!-- 客户新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmCustomerSaveReqVO } from '@/api/crm/customer'
import type { UserSimpleRespVO } from '@/api/system/user'

import { createCustomer, getCustomer, updateCustomer } from '@/api/crm/customer'
import { getSimpleUserList } from '@/api/system/user'
import { getCurrentUserId } from '@/utils/auth'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { AreaCascader } from '@/views/system/area/components'

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}客户`)
const formLoading = ref(false)
const defaultData: Partial<CrmCustomerSaveReqVO> = {
  id: undefined,
  name: undefined,
  contactNextTime: undefined,
  ownerUserId: 0,
  mobile: undefined,
  telephone: undefined,
  qq: undefined,
  wechat: undefined,
  email: undefined,
  areaId: undefined,
  detailAddress: undefined,
  industryId: undefined,
  level: undefined,
  source: undefined,
  remark: undefined
}
const formData = ref<Partial<CrmCustomerSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<CrmCustomerSaveReqVO>>({
  name: [{ required: true, message: '客户名称不能为空', trigger: 'blur' }],
  ownerUserId: [{ required: true, message: '负责人不能为空', trigger: 'change' }],
  mobile: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }],
  email: [
    { type: 'email', message: '邮箱格式不正确', trigger: ['blur', 'change'] },
    { max: 255, message: '邮箱长度不能超过 255 个字符', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()
const userOptions = ref<UserSimpleRespVO[]>([])

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getCustomer(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  // 加载负责人选项
  userOptions.value = await getSimpleUserList()
  // 新增时默认负责人为自己
  if (!formData.value.id) {
    formData.value.ownerUserId = getCurrentUserId()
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
    const data = formData.value as CrmCustomerSaveReqVO
    if (!formData.value.id) {
      await createCustomer(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateCustomer(data)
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
  <Dialog v-model="dialogVisible" :title="title">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="客户名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入客户名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="客户来源" prop="source">
            <ElSelect v-model="formData.source" placeholder="请选择客户来源" class="w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.CRM_CUSTOMER_SOURCE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="手机" prop="mobile">
            <ElInput v-model="formData.mobile" placeholder="请输入手机" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="负责人" prop="ownerUserId">
            <ElSelect v-model="formData.ownerUserId" :disabled="!!formData.id" class="w-1/1">
              <ElOption
                v-for="item in userOptions"
                :key="item.id"
                :label="item.nickname"
                :value="item.id"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="电话" prop="telephone">
            <ElInput v-model="formData.telephone" placeholder="请输入电话" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="邮箱" prop="email">
            <ElInput v-model="formData.email" placeholder="请输入邮箱" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="微信" prop="wechat">
            <ElInput v-model="formData.wechat" placeholder="请输入微信" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="QQ" prop="qq">
            <ElInput v-model="formData.qq" placeholder="请输入 QQ" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="客户行业" prop="industryId">
            <ElSelect v-model="formData.industryId" placeholder="请选择客户行业" class="w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.CRM_CUSTOMER_INDUSTRY)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="客户级别" prop="level">
            <ElSelect v-model="formData.level" placeholder="请选择客户级别" class="w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.CRM_CUSTOMER_LEVEL)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="地址" prop="areaId">
            <AreaCascader v-model="formData.areaId" class="w-1/1" placeholder="请选择城市" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="详细地址" prop="detailAddress">
            <ElInput v-model="formData.detailAddress" placeholder="请输入详细地址" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="下次联系时间" prop="contactNextTime">
            <ElDatePicker
              v-model="formData.contactNextTime"
              placeholder="选择下次联系时间"
              type="datetime"
              value-format="x"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="备注" prop="remark">
            <ElInput type="textarea" v-model="formData.remark" placeholder="请输入备注" />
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
