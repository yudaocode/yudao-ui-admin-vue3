<!-- 短信模板新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SmsChannelSimpleRespVO } from '@/api/system/sms/channel'
import type { SmsTemplateSaveReqVO } from '@/api/system/sms/template'

import { getSimpleSmsChannelList } from '@/api/system/sms/channel'
import { createSmsTemplate, getSmsTemplate, updateSmsTemplate } from '@/api/system/sms/template'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'SystemSmsTemplateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}短信模板`)
const formLoading = ref(false)
const defaultData: Partial<SmsTemplateSaveReqVO> = {
  type: undefined,
  status: CommonStatusEnum.ENABLE,
  code: '',
  name: '',
  content: '',
  remark: '',
  apiTemplateId: '',
  channelId: undefined
}
const formData = ref<Partial<SmsTemplateSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<SmsTemplateSaveReqVO>>({
  type: [{ required: true, message: '短信类型不能为空', trigger: 'change' }],
  status: [{ required: true, message: '开启状态不能为空', trigger: 'blur' }],
  code: [{ required: true, message: '模板编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '模板名称不能为空', trigger: 'blur' }],
  content: [{ required: true, message: '模板内容不能为空', trigger: 'blur' }],
  apiTemplateId: [{ required: true, message: '短信 API 的模板编号不能为空', trigger: 'blur' }],
  channelId: [{ required: true, message: '短信渠道编号不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const channelList = ref<SmsChannelSimpleRespVO[]>([])

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getSmsTemplate(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  // 加载短信渠道选项
  channelList.value = await getSimpleSmsChannelList()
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
    const data = formData.value as SmsTemplateSaveReqVO
    if (data.id) {
      await updateSmsTemplate(data)
    } else {
      await createSmsTemplate(data)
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
  formRef.value?.clearValidate()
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
      label-width="140px"
    >
      <ElFormItem label="短信渠道编号" prop="channelId">
        <ElSelect v-model="formData.channelId" placeholder="请选择短信渠道编号">
          <ElOption
            v-for="channel in buildStatusOptions(channelList)"
            :key="channel.id"
            :label="
              channel.signature +
              `【 ${getDictLabel(DICT_TYPE.SYSTEM_SMS_CHANNEL_CODE, channel.code)}】`
            "
            :value="channel.id"
            :disabled="channel.disabled"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="短信类型" prop="type">
        <ElSelect v-model="formData.type" placeholder="请选择短信类型">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_SMS_TEMPLATE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="模板编号" prop="code">
        <ElInput v-model="formData.code" placeholder="请输入模板编号" />
      </ElFormItem>
      <ElFormItem label="模板名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入模板名称" />
      </ElFormItem>
      <ElFormItem label="模板内容" prop="content">
        <ElInput v-model="formData.content" placeholder="请输入模板内容" type="textarea" />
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
      <ElFormItem label="短信 API 模板编号" prop="apiTemplateId">
        <ElInput v-model="formData.apiTemplateId" placeholder="请输入短信 API 的模板编号" />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model="formData.remark" placeholder="请输入备注" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
