<script setup lang="ts">
import HttpRequestParamSetting from './http-request-param-setting.vue'
import { useFormFields } from '../../node'

const props = defineProps<{
  setting: Record<string, any>
  responseEnable: boolean
  formItemPrefix: string
}>()
const { setting } = toRefs(props)
const emits = defineEmits(['update:setting'])
watch(
  () => setting,
  (val) => {
    emits('update:setting', val)
  }
)

const formFields = useFormFields() // 流程表单字段

/** 添加 HTTP 请求返回值设置项 */
function addHttpResponseSetting(responseSetting: Record<string, string>[]) {
  responseSetting.push({
    key: '',
    value: ''
  })
}

/** 删除 HTTP 请求返回值设置项 */
function deleteHttpResponseSetting(responseSetting: Record<string, string>[], index: number) {
  responseSetting.splice(index, 1)
}
</script>

<template>
  <ElFormItem>
    <ElAlert
      title="仅支持 POST 请求，以请求体方式接收参数"
      type="warning"
      show-icon
      :closable="false"
    />
  </ElFormItem>
  <!-- 请求地址-->
  <ElFormItem
    label-position="top"
    label="请求地址"
    :prop="`${formItemPrefix}.url`"
    :rules="{
      required: true,
      message: '请求地址不能为空',
      trigger: 'blur'
    }"
  >
    <ElInput v-model="setting.url" />
  </ElFormItem>
  <!-- 请求头，请求体设置-->
  <HttpRequestParamSetting :header="setting.header" :body="setting.body" :bind="formItemPrefix" />
  <!-- 返回值设置-->
  <div v-if="responseEnable">
    <ElFormItem label="返回值" label-position="top">
      <ElAlert
        title="通过请求返回值, 可以修改流程表单的值"
        type="warning"
        show-icon
        :closable="false"
      />
    </ElFormItem>
    <ElFormItem>
      <div class="flex pt-4" v-for="(item, index) in setting.response" :key="index">
        <div class="mr-2">
          <ElFormItem
            :prop="`${formItemPrefix}.response.${index}.key`"
            :rules="{
              required: true,
              message: '表单字段不能为空',
              trigger: 'blur'
            }"
          >
            <ElSelect class="w-160px!" v-model="item.key" placeholder="请选择表单字段">
              <ElOption
                v-for="(field, fIdx) in formFields"
                :key="fIdx"
                :label="field.title"
                :value="field.field"
                :disabled="!field.required"
              />
            </ElSelect>
          </ElFormItem>
        </div>
        <div class="mr-2">
          <ElFormItem
            :prop="`${formItemPrefix}.response.${index}.value`"
            :rules="{
              required: true,
              message: '请求返回字段不能为空',
              trigger: 'blur'
            }"
          >
            <ElInput class="w-160px" v-model="item.value" placeholder="请求返回字段" />
          </ElFormItem>
        </div>
        <div class="mr-1 pt-1 cursor-pointer">
          <Icon
            icon="ep:delete"
            :size="18"
            @click="deleteHttpResponseSetting(setting.response!, Number(index))"
          />
        </div>
      </div>
    </ElFormItem>
    <div class="pt-1">
      <ElButton type="primary" text @click="addHttpResponseSetting(setting.response!)">
        <Icon icon="ep:plus" class="mr-5px" />添加一行
      </ElButton>
    </div>
  </div>
</template>
