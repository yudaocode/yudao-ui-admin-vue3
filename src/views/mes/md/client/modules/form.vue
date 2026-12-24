<!-- 客户新增、编辑和详情表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesMdClientRespVO, MesMdClientSaveReqVO } from '@/api/mes/md/client'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createClient, getClient, updateClient } from '@/api/mes/md/client'
import { EMAIL_REGEX } from '@/utils'
import { DICT_TYPE, CommonStatusEnum, MesAutoCodeRuleCode } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import ClientProductSalesLineList from './product-sales-line-list.vue'
import ClientProductSalesList from './product-sales-list.vue'

defineOptions({ name: 'MdClientForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = computed(() => {
  const titles: Record<string, string> = {
    create: '新增客户',
    update: '编辑客户',
    detail: '查看客户'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 详情
const isDetail = computed(() => formType.value === 'detail')
const activeTab = ref('productSalesLine')
const defaultData: Partial<MesMdClientRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  nickname: undefined,
  englishName: undefined,
  description: undefined,
  logo: undefined,
  type: undefined,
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
const formData = ref<Partial<MesMdClientRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [
    { required: true, message: '客户编码不能为空', trigger: 'blur' },
    { max: 64, message: '客户编码长度不能超过 64 个字符', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '客户名称不能为空', trigger: 'blur' },
    { max: 100, message: '客户名称不能超过100个字符', trigger: 'blur' }
  ],
  type: [{ required: true, message: '客户类型不能为空', trigger: 'change' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }],
  email: [
    {
      pattern: EMAIL_REGEX,
      message: '请输入正确的邮箱地址',
      trigger: ['blur', 'change']
    },
    { max: 255, message: '客户邮箱地址长度不能超过 255 个字符', trigger: ['blur', 'change'] }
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

/** 生成客户编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.MD_CLIENT_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  activeTab.value = 'productSalesLine'
  resetForm()
  if (!id) {
    return
  }
  // 修改/详情时，设置数据
  formLoading.value = true
  try {
    formData.value = await getClient(id)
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
    const data = formData.value as MesMdClientSaveReqVO
    if (formType.value === 'create') {
      await createClient(data)
    } else {
      await updateClient(data)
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
          <ElFormItem label="客户编码" prop="code">
            <ElInput v-model="formData.code" placeholder="请输入客户编码">
              <template #append>
                <ElButton @click="generateCode"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="客户名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入客户名称" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="客户简称" prop="nickname">
            <ElInput v-model="formData.nickname" placeholder="请输入客户简称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="客户英文名称" prop="englishName">
            <ElInput v-model="formData.englishName" placeholder="请输入客户英文名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="客户类型" prop="type">
            <ElSelect v-model="formData.type" placeholder="请选择客户类型" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_CLIENT_TYPE)"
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
          <ElFormItem label="客户简介" prop="description">
            <ElInput v-model="formData.description" type="textarea" placeholder="请输入客户简介" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="客户地址" prop="address">
            <ElInput v-model="formData.address" type="textarea" placeholder="请输入客户地址" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="客户官网地址" prop="website">
            <ElInput v-model="formData.website" placeholder="请输入客户官网地址" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="客户邮箱地址" prop="email">
            <ElInput v-model="formData.email" placeholder="请输入客户邮箱地址" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="客户电话" prop="telephone">
            <ElInput v-model="formData.telephone" placeholder="请输入客户电话" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="客户LOGO" prop="logo">
            <ElInput v-model="formData.logo" placeholder="请输入客户LOGO地址" />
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
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <!-- 编辑/详情时显示关联数据 tab -->
    <ElTabs v-if="formType !== 'create' && formData.id" v-model="activeTab" class="mt-10px">
      <ElTabPane label="产品清单" name="productSalesLine" lazy>
        <ClientProductSalesLineList :clientId="formData.id" />
      </ElTabPane>
      <ElTabPane label="销售记录" name="productSales" lazy>
        <ClientProductSalesList :clientId="formData.id" />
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
