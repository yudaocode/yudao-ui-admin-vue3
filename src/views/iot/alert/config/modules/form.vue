<!-- 告警配置新增和编辑表单 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { IotAlertConfigSaveReqVO } from '@/api/iot/alert/config'
import type { UserSimpleRespVO } from '@/api/system/user'

import { createAlertConfig, getAlertConfig, updateAlertConfig } from '@/api/iot/alert/config'
import { getSimpleSceneRuleList } from '@/api/iot/rule/scene'
import { getSimpleUserList } from '@/api/system/user'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { IotAlertReceiveTypeEnum } from '@/views/iot/utils/constants'
import { MailTemplateSelect } from '@/views/system/mail/template/components'
import { NotifyTemplateSelect } from '@/views/system/notify/template/components'
import { SmsTemplateSelect } from '@/views/system/sms/template/components'

defineOptions({ name: 'AlertConfigForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单类型：create 新增；update 编辑
const title = computed(() => `${formType.value === 'update' ? '编辑' : '新增'}告警配置`)
const formLoading = ref(false)
const formData = ref<{
  id?: number
  name?: string
  description?: string
  level?: number
  status?: number
  sceneRuleIds: number[]
  receiveUserIds: number[]
  receiveTypes: number[]
  smsTemplateCode?: string
  mailTemplateCode?: string
  notifyTemplateCode?: string
}>({
  id: undefined,
  name: undefined,
  description: undefined,
  level: undefined,
  status: CommonStatusEnum.ENABLE,
  sceneRuleIds: [],
  receiveUserIds: [],
  receiveTypes: [],
  smsTemplateCode: undefined,
  mailTemplateCode: undefined,
  notifyTemplateCode: undefined
})
const formRules = reactive<Record<string, any>>({
  name: [{ required: true, message: '配置名称不能为空', trigger: 'blur' }],
  level: [{ required: true, message: '告警级别不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '配置状态不能为空', trigger: 'blur' }],
  sceneRuleIds: [{ required: true, message: '关联场景联动规则不能为空', trigger: 'blur' }],
  receiveUserIds: [{ required: true, message: '接收用户不能为空', trigger: 'blur' }],
  receiveTypes: [{ required: true, message: '接收类型不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const sceneRuleOptions = ref<any[]>([])
const userOptions = ref<UserSimpleRespVO[]>([])

/** 按接收类型同步模板校验规则 */
function syncTemplateFormRules() {
  const types = formData.value.receiveTypes || []
  if (types.includes(IotAlertReceiveTypeEnum.SMS)) {
    formRules.smsTemplateCode = [{ required: true, message: '短信模板不能为空', trigger: 'change' }]
  } else {
    delete formRules.smsTemplateCode
  }
  if (types.includes(IotAlertReceiveTypeEnum.MAIL)) {
    formRules.mailTemplateCode = [
      { required: true, message: '邮件模板不能为空', trigger: 'change' }
    ]
  } else {
    delete formRules.mailTemplateCode
  }
  if (types.includes(IotAlertReceiveTypeEnum.NOTIFY)) {
    formRules.notifyTemplateCode = [
      { required: true, message: '站内信模板不能为空', trigger: 'change' }
    ]
  } else {
    delete formRules.notifyTemplateCode
  }
}

/** 接收类型变化时，清空不再需要的模板并同步校验规则 */
watch(
  () => formData.value.receiveTypes,
  (types) => {
    if (!types?.includes(IotAlertReceiveTypeEnum.SMS)) {
      formData.value.smsTemplateCode = undefined
    }
    if (!types?.includes(IotAlertReceiveTypeEnum.MAIL)) {
      formData.value.mailTemplateCode = undefined
    }
    if (!types?.includes(IotAlertReceiveTypeEnum.NOTIFY)) {
      formData.value.notifyTemplateCode = undefined
    }
    syncTemplateFormRules()
  },
  { deep: true }
)

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getAlertConfig(id)
      syncTemplateFormRules()
    } finally {
      formLoading.value = false
    }
  }

  await loadOptions()
}

/** 加载场景联动规则和接收用户选项 */
async function loadOptions() {
  try {
    const [scenes, users] = await Promise.all([getSimpleSceneRuleList(), getSimpleUserList()])
    sceneRuleOptions.value = scenes
    userOptions.value = users
  } catch (error) {
    console.error('加载选项数据失败:', error)
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as IotAlertConfigSaveReqVO
    if (formType.value === 'create') {
      await createAlertConfig(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateAlertConfig(data)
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
    name: undefined,
    description: undefined,
    level: undefined,
    status: CommonStatusEnum.ENABLE,
    sceneRuleIds: [],
    receiveUserIds: [],
    receiveTypes: [],
    smsTemplateCode: undefined,
    mailTemplateCode: undefined,
    notifyTemplateCode: undefined
  }
  syncTemplateFormRules()
  formRef.value?.resetFields()
}

defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="140px"
      v-loading="formLoading"
    >
      <el-form-item label="配置名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入配置名称" />
      </el-form-item>
      <el-form-item label="配置描述" prop="description">
        <el-input v-model="formData.description" placeholder="请输入配置描述" />
      </el-form-item>
      <el-form-item label="告警级别" prop="level">
        <el-select v-model="formData.level" placeholder="请选择告警级别">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.IOT_ALERT_LEVEL)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="配置状态" prop="status">
        <el-select v-model="formData.status">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="关联场景联动规则" prop="sceneRuleIds">
        <el-select
          v-model="formData.sceneRuleIds"
          multiple
          placeholder="请选择关联的场景联动规则"
          class="w-full"
        >
          <el-option
            v-for="scene in sceneRuleOptions"
            :key="scene.id"
            :label="scene.name"
            :value="scene.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="接收的用户" prop="receiveUserIds">
        <el-select
          v-model="formData.receiveUserIds"
          multiple
          placeholder="请选择接收的用户"
          class="w-full"
        >
          <el-option
            v-for="user in userOptions"
            :key="user.id"
            :label="user.nickname"
            :value="user.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="接收类型" prop="receiveTypes">
        <el-select
          v-model="formData.receiveTypes"
          multiple
          placeholder="请选择接收类型"
          class="w-full"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.IOT_ALERT_RECEIVE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        v-if="formData.receiveTypes?.includes(IotAlertReceiveTypeEnum.SMS)"
        label="短信模板"
        prop="smsTemplateCode"
      >
        <SmsTemplateSelect v-model="formData.smsTemplateCode" />
      </el-form-item>
      <el-form-item
        v-if="formData.receiveTypes?.includes(IotAlertReceiveTypeEnum.MAIL)"
        label="邮件模板"
        prop="mailTemplateCode"
      >
        <MailTemplateSelect v-model="formData.mailTemplateCode" />
      </el-form-item>
      <el-form-item
        v-if="formData.receiveTypes?.includes(IotAlertReceiveTypeEnum.NOTIFY)"
        label="站内信模板"
        prop="notifyTemplateCode"
      >
        <NotifyTemplateSelect v-model="formData.notifyTemplateCode" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
