<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { NotifyTemplateSendReqVO } from '@/api/system/notify/template'

import { getNotifyTemplate, sendNotify } from '@/api/system/notify/template'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'SystemNotifyTemplateSendForm' })

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<
  Partial<NotifyTemplateSendReqVO> & {
    content: string
    params: string[]
    templateParams: Record<string, any>
  }
>({
  content: '',
  params: [],
  userId: undefined,
  userType: 1,
  templateCode: '',
  templateParams: {}
})
const formRules = reactive({
  userId: [{ required: true, message: '用户编号不能为空', trigger: 'change' }],
  templateCode: [{ required: true, message: '模版编号不能为空', trigger: 'blur' }],
  templateParams: {}
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  resetForm()
  formLoading.value = true
  try {
    const data = await getNotifyTemplate(id)
    // 按模板参数生成动态表单项
    formData.value.content = data.content
    formData.value.params = data.params!
    formData.value.templateCode = data.code
    formData.value.templateParams = data.params!.reduce<Record<string, any>>((obj, item) => {
      obj[item] = '' // 给每个动态属性赋值，避免无法读取
      return obj
    }, {})
    formRules.templateParams = data.params!.reduce<Record<string, any>>((obj, item) => {
      obj[item] = { required: true, message: '参数 ' + item + ' 不能为空', trigger: 'blur' }
      return obj
    }, {})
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
    const data = formData.value as NotifyTemplateSendReqVO
    const logId = await sendNotify(data)
    if (logId) {
      message.success('提交发送成功！发送结果，见发送日志编号：' + logId)
    }
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    content: '',
    params: [],
    userId: undefined,
    userType: 1,
    templateCode: '',
    templateParams: {}
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="测试发送" :max-height="500">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="140px"
    >
      <ElFormItem label="模板内容" prop="content">
        <ElInput v-model="formData.content" placeholder="请输入模板内容" readonly type="textarea" />
      </ElFormItem>
      <ElFormItem label="用户类型" prop="userType">
        <ElRadioGroup v-model="formData.userType">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.USER_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem v-show="formData.userType === 1" label="接收人ID" prop="userId">
        <ElInput v-model="formData.userId" style="width: 160px" />
      </ElFormItem>
      <ElFormItem v-if="formData.userType === 2" label="接收人" prop="userId">
        <UserSelect v-model="formData.userId" :clearable="false" placeholder="请选择接收人" />
      </ElFormItem>
      <ElFormItem
        v-for="param in formData.params"
        :key="param"
        :label="'参数 {' + param + '}'"
        :prop="'templateParams.' + param"
      >
        <ElInput
          v-model="formData.templateParams[param]"
          :placeholder="'请输入 ' + param + ' 参数'"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
