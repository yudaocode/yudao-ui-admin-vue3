<!-- 供应商新增、编辑和详情表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesMdVendorRespVO, MesMdVendorSaveReqVO } from '@/api/mes/md/vendor'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createVendor, getVendor, updateVendor } from '@/api/mes/md/vendor'
import { EMAIL_REGEX } from '@/utils'
import { DICT_TYPE, CommonStatusEnum, MesAutoCodeRuleCode } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'

import VendorItemReceiptLineList from './item-receipt-line-list.vue'
import VendorItemReceiptList from './item-receipt-list.vue'

defineOptions({ name: 'MdVendorForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = computed(() => {
  const titles: Record<string, string> = {
    create: '新增供应商',
    update: '编辑供应商',
    detail: '查看供应商'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 详情
const isDetail = computed(() => formType.value === 'detail')
const activeTab = ref('itemReceiptLine')
const defaultData: Partial<MesMdVendorRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  nickname: undefined,
  englishName: undefined,
  description: undefined,
  logo: undefined,
  level: undefined,
  score: undefined,
  address: undefined,
  website: undefined,
  email: undefined,
  telephone: undefined,
  contact1Name: undefined,
  contact1Telephone: undefined,
  contact1Email: undefined,
  contact2Name: undefined,
  contact2Telephone: undefined,
  contact2Email: undefined,
  creditCode: undefined,
  status: CommonStatusEnum.ENABLE,
  remark: undefined
}
const formData = ref<Partial<MesMdVendorRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [
    { required: true, message: '供应商编码不能为空', trigger: 'blur' },
    { max: 64, message: '供应商编码长度不能超过 64 个字符', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '供应商名称不能为空', trigger: 'blur' },
    { max: 100, message: '供应商名称不能超过 100 个字符', trigger: 'blur' }
  ],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }],
  email: [
    {
      pattern: EMAIL_REGEX,
      message: '请输入正确的邮箱地址',
      trigger: ['blur', 'change']
    },
    { max: 255, message: '邮箱地址长度不能超过 255 个字符', trigger: ['blur', 'change'] }
  ],
  contact1Email: [
    {
      pattern: EMAIL_REGEX,
      message: '请输入正确的邮箱地址',
      trigger: ['blur', 'change']
    },
    { max: 255, message: '联系人1-邮箱长度不能超过 255 个字符', trigger: ['blur', 'change'] }
  ],
  contact2Email: [
    {
      pattern: EMAIL_REGEX,
      message: '请输入正确的邮箱地址',
      trigger: ['blur', 'change']
    },
    { max: 255, message: '联系人2-邮箱长度不能超过 255 个字符', trigger: ['blur', 'change'] }
  ]
})
const formRef = ref<FormInstance>()

/** 生成供应商编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.MD_VENDOR_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  activeTab.value = 'itemReceiptLine'
  resetForm()
  if (!id) {
    return
  }
  // 修改/详情时，设置数据
  formLoading.value = true
  try {
    formData.value = await getVendor(id)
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
    const data = formData.value as MesMdVendorSaveReqVO
    if (formType.value === 'create') {
      await createVendor(data)
    } else {
      await updateVendor(data)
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="960px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="供应商编码" prop="code">
            <ElInput v-model="formData.code" placeholder="请输入供应商编码">
              <template #append>
                <ElButton @click="generateCode"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="供应商名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入供应商名称" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="供应商简称" prop="nickname">
            <ElInput v-model="formData.nickname" placeholder="请输入供应商简称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="英文名称" prop="englishName">
            <ElInput v-model="formData.englishName" placeholder="请输入供应商英文名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="供应商等级" prop="level">
            <ElSelect v-model="formData.level" placeholder="请选择供应商等级" class="!w-1/1">
              <ElOption
                v-for="dict in getStringDictOptions(DICT_TYPE.MES_VENDOR_LEVEL)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="供应商简介" prop="description">
            <ElInput
              v-model="formData.description"
              type="textarea"
              placeholder="请输入供应商简介"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="供应商地址" prop="address">
            <ElInput v-model="formData.address" type="textarea" placeholder="请输入供应商地址" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="官网地址" prop="website">
            <ElInput v-model="formData.website" placeholder="请输入供应商官网地址" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="邮箱地址" prop="email">
            <ElInput v-model="formData.email" placeholder="请输入供应商邮箱地址" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="供应商电话" prop="telephone">
            <ElInput v-model="formData.telephone" placeholder="请输入供应商电话" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="供应商评分" prop="score">
            <ElInputNumber v-model="formData.score" :min="0" :max="100" class="!w-1/1" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="联系人1" prop="contact1Name">
            <ElInput v-model="formData.contact1Name" placeholder="请输入联系人1" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="联系人1-电话" prop="contact1Telephone">
            <ElInput v-model="formData.contact1Telephone" placeholder="请输入联系人1电话" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="联系人1-邮箱" prop="contact1Email">
            <ElInput v-model="formData.contact1Email" placeholder="请输入联系人1邮箱" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="联系人2" prop="contact2Name">
            <ElInput v-model="formData.contact2Name" placeholder="请输入联系人2" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="联系人2-电话" prop="contact2Telephone">
            <ElInput v-model="formData.contact2Telephone" placeholder="请输入联系人2电话" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="联系人2-邮箱" prop="contact2Email">
            <ElInput v-model="formData.contact2Email" placeholder="请输入联系人2邮箱" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="社会信用代码" prop="creditCode">
            <ElInput v-model="formData.creditCode" placeholder="请输入统一社会信用代码" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="状态" prop="status">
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
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="供应商 LOGO" prop="logo">
            <ElInput v-model="formData.logo" placeholder="请输入供应商 LOGO 地址" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <!-- 编辑/详情时显示关联数据 tab -->
    <ElTabs v-if="formData.id" v-model="activeTab" class="mt-10px">
      <ElTabPane label="物料清单" name="itemReceiptLine" lazy>
        <VendorItemReceiptLineList :vendorId="formData.id" />
      </ElTabPane>
      <ElTabPane label="采购记录" name="itemReceipt" lazy>
        <VendorItemReceiptList :vendorId="formData.id" />
      </ElTabPane>
    </ElTabs>
    <template #footer>
      <ElButton v-if="!isDetail" @click="submitForm" type="primary" :disabled="formLoading">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
