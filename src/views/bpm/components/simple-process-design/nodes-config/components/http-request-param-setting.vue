<script setup lang="ts">
import type { HttpRequestParam } from '../../consts'
import { BpmHttpRequestParamTypeEnum } from '@/utils/constants'

import { BPM_HTTP_REQUEST_PARAM_TYPES } from '../../consts'
import { useFormFieldsAndStartUser } from '../../node'
defineOptions({
  name: 'HttpRequestParamSetting'
})

const props = withDefaults(
  defineProps<{
    header?: HttpRequestParam[]
    body?: HttpRequestParam[]
    bind: string
  }>(),
  {
    header: () => [],
    body: () => []
  }
)

const formFieldOptions = useFormFieldsAndStartUser() // 流程表单字段和发起人字段

/** 监听类型变化，清空值 */
function handleTypeChange(item: HttpRequestParam) {
  // 当类型改变时，清空值
  item.value = ''
}

/** 添加请求配置项 */
function addHttpRequestParam(arr: HttpRequestParam[]) {
  arr.push({
    key: '',
    type: BpmHttpRequestParamTypeEnum.FIXED_VALUE,
    value: ''
  })
}

/** 删除请求配置项 */
function deleteHttpRequestParam(arr: HttpRequestParam[], index: number) {
  arr.splice(index, 1)
}
</script>

<template>
  <ElFormItem label-position="top" label="请求头">
    <div class="flex pb-4" v-for="(item, index) in props.header" :key="index">
      <div class="mr-2">
        <ElFormItem
          :prop="`${bind}.header.${index}.key`"
          :rules="{
            required: true,
            message: '参数名不能为空',
            trigger: 'blur'
          }"
        >
          <ElInput v-model="item.key" style="width: 160px" />
        </ElFormItem>
      </div>
      <div class="mr-2">
        <ElFormItem>
          <ElSelect v-model="item.type" style="width: 160px" @change="handleTypeChange(item)">
            <ElOption
              v-for="types in BPM_HTTP_REQUEST_PARAM_TYPES"
              :key="types.value"
              :label="types.label"
              :value="types.value"
            />
          </ElSelect>
        </ElFormItem>
      </div>
      <div class="mr-2">
        <ElFormItem
          :prop="`${bind}.header.${index}.value`"
          :rules="{
            required: true,
            message: '参数值不能为空',
            trigger: 'blur'
          }"
        >
          <ElInput
            v-if="item.type === BpmHttpRequestParamTypeEnum.FIXED_VALUE"
            v-model="item.value"
            style="width: 200px"
          />
        </ElFormItem>
        <ElFormItem
          :prop="`${bind}.header.${index}.value`"
          :rules="{
            required: true,
            message: '参数值不能为空',
            trigger: 'change'
          }"
        >
          <ElSelect
            v-if="item.type === BpmHttpRequestParamTypeEnum.FROM_FORM"
            v-model="item.value"
            style="width: 200px"
          >
            <ElOption
              v-for="(field, fIdx) in formFieldOptions"
              :key="fIdx"
              :label="field.title"
              :value="field.field"
              :disabled="!field.required"
            />
          </ElSelect>
        </ElFormItem>
      </div>
      <div class="mr-1 flex items-center">
        <Icon icon="ep:delete" :size="18" @click="deleteHttpRequestParam(props.header, index)" />
      </div>
    </div>
    <ElButton type="primary" text @click="addHttpRequestParam(props.header)">
      <Icon icon="ep:plus" class="mr-5px" />添加一行
    </ElButton>
  </ElFormItem>
  <ElFormItem label-position="top" label="请求体">
    <div class="flex pb-4" v-for="(item, index) in props.body" :key="index">
      <div class="mr-2">
        <ElFormItem
          :prop="`${bind}.body.${index}.key`"
          :rules="{
            required: true,
            message: '参数名不能为空',
            trigger: 'blur'
          }"
        >
          <ElInput v-model="item.key" style="width: 160px" />
        </ElFormItem>
      </div>
      <div class="mr-2">
        <ElFormItem>
          <ElSelect v-model="item.type" style="width: 160px" @change="handleTypeChange(item)">
            <ElOption
              v-for="types in BPM_HTTP_REQUEST_PARAM_TYPES"
              :key="types.value"
              :label="types.label"
              :value="types.value"
            />
          </ElSelect>
        </ElFormItem>
      </div>
      <div class="mr-2">
        <ElFormItem
          :prop="`${bind}.body.${index}.value`"
          :rules="{
            required: true,
            message: '参数值不能为空',
            trigger: 'blur'
          }"
        >
          <ElInput
            v-if="item.type === BpmHttpRequestParamTypeEnum.FIXED_VALUE"
            v-model="item.value"
            style="width: 200px"
          />
        </ElFormItem>
        <ElFormItem
          :prop="`${bind}.body.${index}.value`"
          :rules="{
            required: true,
            message: '参数值不能为空',
            trigger: 'change'
          }"
        >
          <ElSelect
            v-if="item.type === BpmHttpRequestParamTypeEnum.FROM_FORM"
            v-model="item.value"
            style="width: 200px"
          >
            <ElOption
              v-for="(field, fIdx) in formFieldOptions"
              :key="fIdx"
              :label="field.title"
              :value="field.field"
              :disabled="!field.required"
            />
          </ElSelect>
        </ElFormItem>
      </div>
      <div class="mr-1 flex items-center">
        <Icon icon="ep:delete" :size="18" @click="deleteHttpRequestParam(props.body, index)" />
      </div>
    </div>
    <ElButton type="primary" text @click="addHttpRequestParam(props.body)">
      <Icon icon="ep:plus" class="mr-5px" />添加一行
    </ElButton>
  </ElFormItem>
</template>
