<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MpMessageTemplateRespVO, MpMessageTemplateSendReqVO } from '@/api/mp/message-template'
import type { MpUserRespVO } from '@/api/mp/user'

import { sendMessageTemplate } from '@/api/mp/message-template'
import { getUserPage } from '@/api/mp/user'

/** 表单数据：data 是 JSON 文本，提交时再解析；小程序信息提交时拼成 miniprogram */
type SendFormData = Omit<MpMessageTemplateSendReqVO, 'data'> & {
  data?: string
  miniProgramAppId?: string
  miniProgramPagePath?: string
}

const message = useMessage()
const templateDataPlaceholder =
  '请输入模板数据（JSON 格式），例如：{"keyword1": {"value": "测试内容"}}'

const dialogVisible = ref(false)
const loading = ref(false) // 提交加载中
const templateTitle = ref('')
const accountId = ref<number>() // 模板所属的公众号编号，用于搜索粉丝

const formRef = ref<FormInstance>()
const formData = ref<SendFormData>({
  id: undefined!,
  userId: undefined!,
  data: '',
  url: '',
  miniProgramAppId: '',
  miniProgramPagePath: ''
})
const formRules = reactive({
  userId: [{ required: true, message: '请选择用户', trigger: 'change' }]
})

// 用户搜索相关
const userLoading = ref(false)
const userList = ref<MpUserRespVO[]>([])

/** 搜索公众号粉丝 */
async function searchUser(query: string) {
  if (!accountId.value) {
    return
  }
  userLoading.value = true
  try {
    const data = await getUserPage({
      pageNo: 1,
      pageSize: 20,
      accountId: accountId.value,
      nickname: query || undefined
    })
    userList.value = data.list || []
  } finally {
    userLoading.value = false
  }
}

/** 打开表单 */
async function open(row: MpMessageTemplateRespVO) {
  resetForm()
  dialogVisible.value = true
  // 设置表单数据
  formData.value.id = row.id
  accountId.value = row.accountId
  templateTitle.value = row.title
  // 加载公众号粉丝
  await searchUser('')
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  loading.value = true
  try {
    // miniProgramAppId、miniProgramPagePath 后端不接收
    const sendData: Omit<SendFormData, 'data'> & { data?: string | Record<string, string> } = {
      ...formData.value
    }
    // 如果填写了小程序信息，需要拼接成 miniprogram 字段
    if (sendData.miniProgramAppId && sendData.miniProgramPagePath) {
      sendData.miniprogram = JSON.stringify({
        appid: sendData.miniProgramAppId,
        pagepath: sendData.miniProgramPagePath
      })
    }
    // 如果填写了 data 字段
    if (typeof sendData.data === 'string' && sendData.data) {
      try {
        sendData.data = JSON.parse(sendData.data)
      } catch (e) {
        message.error('模板数据格式不正确，请输入有效的 JSON 格式')
        return
      }
    }
    // 提交请求
    await sendMessageTemplate(sendData as MpMessageTemplateSendReqVO)
    message.success('发送成功')
    dialogVisible.value = false
  } finally {
    loading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined!,
    userId: undefined!,
    data: '',
    url: '',
    miniProgramAppId: '',
    miniProgramPagePath: ''
  }
  userList.value = []
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="发送消息模板" v-model="dialogVisible" width="600px">
    <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="120px">
      <ElFormItem label="模板编号">
        <ElInput v-model="formData.id" disabled />
      </ElFormItem>
      <ElFormItem label="模板标题">
        <ElInput v-model="templateTitle" disabled />
      </ElFormItem>
      <ElFormItem label="用户" prop="userId">
        <ElSelect
          v-model="formData.userId"
          filterable
          remote
          reserve-keyword
          placeholder="请输入用户昵称搜索"
          :remote-method="searchUser"
          :loading="userLoading"
          class="!w-full"
        >
          <ElOption
            v-for="user in userList"
            :key="user.id"
            :label="user.nickname || user.openid"
            :value="user.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="模板数据" prop="data">
        <ElInput
          v-model="formData.data"
          type="textarea"
          :rows="4"
          :placeholder="templateDataPlaceholder"
        />
      </ElFormItem>
      <ElFormItem label="跳转链接" prop="url">
        <ElInput v-model="formData.url" placeholder="请输入跳转链接" />
      </ElFormItem>
      <ElFormItem label="小程序 appId" prop="miniProgramAppId">
        <ElInput v-model="formData.miniProgramAppId" placeholder="请输入小程序 appId" />
      </ElFormItem>
      <ElFormItem label="小程序页面路径" prop="miniProgramPagePath">
        <ElInput v-model="formData.miniProgramPagePath" placeholder="请输入小程序页面路径" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" @click="submitForm" :loading="loading">发 送</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
