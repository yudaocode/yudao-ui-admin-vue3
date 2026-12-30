<script lang="ts" setup>
import type { Rule } from '@form-create/element-ui'

import type { BpmFormRespVO } from '@/api/bpm/form'
import type { FormInstance } from 'element-plus'

import { getForm } from '@/api/bpm/form'
import { useFormCreate } from '@/plugins/form-create'
import { DICT_TYPE, BpmModelFormType } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { setPreviewConfAndFields } from '@/components/form-create'

defineProps<{
  formList: (BpmFormRespVO & { disabled?: boolean })[] // 表单精简列表
}>()
const modelData = defineModel<any>()

useFormCreate() // 按需安装 form-create，需在渲染表单之前

const formRef = ref<FormInstance>()
const formPreview = ref({
  formData: {},
  rule: [] as Rule[],
  option: {
    submitBtn: false,
    resetBtn: false,
    formData: {}
  }
})

const rules = {
  formType: [{ required: true, message: '表单类型不能为空', trigger: 'blur' }],
  formId: [{ required: true, message: '流程表单不能为空', trigger: 'blur' }],
  formCustomCreatePath: [{ required: true, message: '表单提交路由不能为空', trigger: 'blur' }],
  formCustomViewPath: [{ required: true, message: '表单查看地址不能为空', trigger: 'blur' }]
}

/** 表单校验 */
async function validate() {
  return (await formRef.value?.validate(() => undefined)) ?? false
}

watch(
  () => modelData.value.formId,
  async (newFormId) => {
    if (newFormId && modelData.value.formType === BpmModelFormType.NORMAL) {
      const data = await getForm(newFormId)
      setPreviewConfAndFields(formPreview.value, data.conf, data.fields)
      // 设置只读
      formPreview.value.rule.forEach((item) => {
        item.props = { ...item.props, disabled: true }
      })
    } else {
      formPreview.value.rule = []
    }
  },
  { immediate: true }
)

defineExpose({
  validate
})
</script>

<template>
  <ElForm ref="formRef" :model="modelData" :rules="rules" label-width="120px" class="mt-20px">
    <ElFormItem label="表单类型" prop="formType" class="mb-20px">
      <ElRadioGroup v-model="modelData.formType">
        <ElRadio
          v-for="dict in getIntDictOptions(DICT_TYPE.BPM_MODEL_FORM_TYPE)"
          :key="dict.value"
          :value="dict.value"
        >
          {{ dict.label }}
        </ElRadio>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem
      v-if="modelData.formType === BpmModelFormType.NORMAL"
      label="流程表单"
      prop="formId"
    >
      <ElSelect v-model="modelData.formId" clearable style="width: 100%">
        <ElOption
          v-for="form in formList"
          :key="form.id"
          :label="form.name"
          :value="form.id"
          :disabled="form.disabled"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem
      v-if="modelData.formType === BpmModelFormType.CUSTOM"
      label="表单提交路由"
      prop="formCustomCreatePath"
    >
      <ElInput
        v-model="modelData.formCustomCreatePath"
        placeholder="请输入表单提交路由"
        style="width: 330px"
      />
      <ElTooltip
        class="item"
        content="自定义表单的提交路径，使用 Vue 的路由地址，例如说：/bpm/oa/leave/create"
        effect="light"
        placement="top"
      >
        <Icon icon="ep:question" class="ml-5px" />
      </ElTooltip>
    </ElFormItem>
    <ElFormItem
      v-if="modelData.formType === BpmModelFormType.CUSTOM"
      label="表单查看地址"
      prop="formCustomViewPath"
    >
      <ElInput
        v-model="modelData.formCustomViewPath"
        placeholder="请输入表单查看的组件地址"
        style="width: 330px"
      />
      <ElTooltip
        class="item"
        content="自定义表单的查看组件地址，使用 Vue 的组件地址，例如说：bpm/oa/leave/detail.vue"
        effect="light"
        placement="top"
      >
        <Icon icon="ep:question" class="ml-5px" />
      </ElTooltip>
    </ElFormItem>
    <!-- 表单预览 -->
    <div
      v-if="
        modelData.formType === BpmModelFormType.NORMAL &&
        modelData.formId &&
        formPreview.rule.length > 0
      "
      class="mt-20px"
    >
      <div class="flex items-center mb-15px">
        <div class="h-15px w-4px bg-[#1890ff] mr-10px"></div>
        <span class="text-15px font-bold">表单预览</span>
      </div>
      <form-create
        v-model="formPreview.formData"
        :rule="formPreview.rule"
        :option="formPreview.option"
      />
    </div>
  </ElForm>
</template>
