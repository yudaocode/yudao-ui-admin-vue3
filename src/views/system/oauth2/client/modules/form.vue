<!-- OAuth2 客户端新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { OAuth2ClientSaveReqVO } from '@/api/system/oauth2/client'

import { createOAuth2Client, getOAuth2Client, updateOAuth2Client } from '@/api/system/oauth2/client'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'

defineOptions({ name: 'SystemOAuth2ClientForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'} OAuth2 客户端`)
const formLoading = ref(false)
const formData = ref<Partial<OAuth2ClientSaveReqVO>>(buildDefaultData())
const formRules = reactive<FormRules<OAuth2ClientSaveReqVO>>({
  clientId: [{ required: true, message: '客户端编号不能为空', trigger: 'blur' }],
  secret: [{ required: true, message: '客户端密钥不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '应用名不能为空', trigger: 'blur' }],
  logo: [{ required: true, message: '应用图标不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }],
  accessTokenValiditySeconds: [
    { required: true, message: '访问令牌的有效期不能为空', trigger: 'blur' }
  ],
  refreshTokenValiditySeconds: [
    { required: true, message: '刷新令牌的有效期不能为空', trigger: 'blur' }
  ],
  redirectUris: [{ required: true, message: '可重定向的 URI 地址不能为空', trigger: 'blur' }],
  authorizedGrantTypes: [{ required: true, message: '授权类型不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 构建表单默认值，数组字段每次新建 */
function buildDefaultData(): Partial<OAuth2ClientSaveReqVO> {
  return {
    id: undefined,
    clientId: undefined,
    secret: undefined,
    name: undefined,
    logo: undefined,
    description: undefined,
    status: CommonStatusEnum.ENABLE,
    accessTokenValiditySeconds: 30 * 60,
    refreshTokenValiditySeconds: 30 * 24 * 60,
    redirectUris: [],
    authorizedGrantTypes: [],
    scopes: [],
    autoApproveScopes: [],
    authorities: [],
    resourceIds: [],
    additionalInformation: undefined
  }
}

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getOAuth2Client(id)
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
    const data = formData.value as OAuth2ClientSaveReqVO
    if (data.id) {
      await updateOAuth2Client(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createOAuth2Client(data)
      message.success(t('common.createSuccess'))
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
  formData.value = buildDefaultData()
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" max-height="500px" scroll>
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="160px"
    >
      <ElFormItem label="客户端编号" prop="secret">
        <ElInput v-model="formData.clientId" placeholder="请输入客户端编号" />
      </ElFormItem>
      <ElFormItem label="客户端密钥" prop="secret">
        <ElInput v-model="formData.secret" placeholder="请输入客户端密钥" />
      </ElFormItem>
      <ElFormItem label="应用名" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入应用名" />
      </ElFormItem>
      <ElFormItem label="应用图标">
        <ImageUpload v-model="formData.logo" />
      </ElFormItem>
      <ElFormItem label="应用描述">
        <ElInput v-model="formData.description" placeholder="请输入应用名" type="textarea" />
      </ElFormItem>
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
      <ElFormItem label="访问令牌的有效期" prop="accessTokenValiditySeconds">
        <ElInputNumber v-model="formData.accessTokenValiditySeconds" placeholder="单位：秒" />
      </ElFormItem>
      <ElFormItem label="刷新令牌的有效期" prop="refreshTokenValiditySeconds">
        <ElInputNumber v-model="formData.refreshTokenValiditySeconds" placeholder="单位：秒" />
      </ElFormItem>
      <ElFormItem label="授权类型" prop="authorizedGrantTypes">
        <ElSelect
          v-model="formData.authorizedGrantTypes"
          filterable
          multiple
          placeholder="请输入授权类型"
          class="w-full"
        >
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.SYSTEM_OAUTH2_GRANT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="授权范围" prop="scopes">
        <ElInputTag
          v-model="formData.scopes"
          placeholder="输入授权范围后按回车确认"
          class="w-full"
        />
      </ElFormItem>
      <ElFormItem label="自动授权范围" prop="autoApproveScopes">
        <ElSelect
          v-model="formData.autoApproveScopes"
          filterable
          multiple
          placeholder="请选择自动授权范围"
          class="w-full"
        >
          <ElOption v-for="scope in formData.scopes" :key="scope" :label="scope" :value="scope" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="可重定向的 URI 地址" prop="redirectUris">
        <ElInputTag
          v-model="formData.redirectUris"
          placeholder="输入可重定向的 URI 地址后按回车确认"
          class="w-full"
        />
      </ElFormItem>
      <ElFormItem label="权限" prop="authorities">
        <ElInputTag
          v-model="formData.authorities"
          placeholder="输入权限后按回车确认"
          class="w-full"
        />
      </ElFormItem>
      <ElFormItem label="资源" prop="resourceIds">
        <ElInputTag
          v-model="formData.resourceIds"
          placeholder="输入资源后按回车确认"
          class="w-full"
        />
      </ElFormItem>
      <ElFormItem label="附加信息" prop="additionalInformation">
        <ElInput
          v-model="formData.additionalInformation"
          placeholder="请输入附加信息，JSON 格式数据"
          type="textarea"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
