<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MpAutoReplyCreateReqVO, MpAutoReplyUpdateReqVO } from '@/api/mp/auto-reply'
import type { Reply } from '@/views/mp/components/wx-reply'

import { AutoReplyMsgType, DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import { WxReplySelect } from '@/views/mp/components/wx-reply'

defineOptions({ name: 'ReplyForm' })

const props = defineProps<{
  modelValue: Partial<MpAutoReplyCreateReqVO & MpAutoReplyUpdateReqVO>
  reply: Reply
  msgType: AutoReplyMsgType
}>()

const emit = defineEmits<{
  'update:reply': [value: Reply]
  'update:modelValue': [value: Partial<MpAutoReplyCreateReqVO & MpAutoReplyUpdateReqVO>]
}>()

const reply = computed<Reply>({
  get: () => props.reply,
  set: (val) => emit('update:reply', val)
})

const replyForm = computed<Partial<MpAutoReplyCreateReqVO & MpAutoReplyUpdateReqVO>>({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const formRef = ref<FormInstance>()

const RequestMessageTypes = ['text', 'image', 'voice', 'video', 'shortvideo', 'location', 'link'] // 允许选择的请求消息类型

const rules = {
  requestKeyword: [
    { required: true, whitespace: true, message: '请求的关键字不能为空', trigger: 'blur' }
  ],
  requestMatch: [{ required: true, message: '请求的关键字的匹配不能为空', trigger: 'blur' }],
  requestMessageType: [{ required: true, message: '请求的消息类型不能为空', trigger: 'change' }]
}

defineExpose({
  resetFields: () => formRef.value?.resetFields(),
  validate: async () => (await formRef.value?.validate(() => undefined)) ?? false
})
</script>

<template>
  <div>
    <ElForm ref="formRef" :model="replyForm" :rules="rules" label-width="80px">
      <ElFormItem
        label="消息类型"
        prop="requestMessageType"
        v-if="msgType === AutoReplyMsgType.Message"
      >
        <ElSelect v-model="replyForm.requestMessageType" placeholder="请选择">
          <template
            v-for="dict in getStringDictOptions(DICT_TYPE.MP_MESSAGE_TYPE)"
            :key="dict.value"
          >
            <ElOption
              v-if="RequestMessageTypes.includes(dict.value)"
              :label="dict.label"
              :value="dict.value"
            />
          </template>
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="匹配类型" prop="requestMatch" v-if="msgType === AutoReplyMsgType.Keyword">
        <ElSelect v-model="replyForm.requestMatch" placeholder="请选择匹配类型" clearable>
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MP_AUTO_REPLY_REQUEST_MATCH)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="关键词" prop="requestKeyword" v-if="msgType === AutoReplyMsgType.Keyword">
        <ElInput v-model="replyForm.requestKeyword" placeholder="请输入内容" clearable />
      </ElFormItem>
      <ElFormItem label="回复消息">
        <WxReplySelect v-model="reply" />
      </ElFormItem>
    </ElForm>
  </div>
</template>

<style scoped></style>
