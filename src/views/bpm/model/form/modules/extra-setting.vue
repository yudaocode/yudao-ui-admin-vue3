<script lang="ts" setup>
import dayjs from 'dayjs'

import { getForm } from '@/api/bpm/form'
import { parseFormFields } from '@/components/form-create'
import { HttpRequestSetting } from '@/views/bpm/components/simple-process-design'
import { AUTO_APPROVAL_TYPES } from '@/views/bpm/components/simple-process-design/consts'
import { BpmAutoApproveType, BpmModelFormType, ProcessVariableEnum } from '@/utils/constants'

import PrintTemplate from '../print-template/custom-print-template.vue'

const modelData = defineModel<any>()

const timeOptions = ref([
  {
    value: '',
    label: '无'
  },
  {
    value: 'DAY',
    label: '精确到日'
  },
  {
    value: 'HOUR',
    label: '精确到时'
  },
  {
    value: 'MINUTE',
    label: '精确到分'
  },
  {
    value: 'SECOND',
    label: '精确到秒'
  }
]) // 自定义流程编号的时间精度选项
const numberExample = computed(() => {
  if (modelData.value.processIdRule.enable) {
    let infix = ''
    switch (modelData.value.processIdRule.infix) {
      case 'DAY':
        infix = dayjs().format('YYYYMMDD')
        break
      case 'HOUR':
        infix = dayjs().format('YYYYMMDDHH')
        break
      case 'MINUTE':
        infix = dayjs().format('YYYYMMDDHHmm')
        break
      case 'SECOND':
        infix = dayjs().format('YYYYMMDDHHmmss')
        break
      default:
        break
    }
    return (
      modelData.value.processIdRule.prefix +
      infix +
      modelData.value.processIdRule.postfix +
      '1'.padStart(modelData.value.processIdRule.length - 1, '0')
    )
  } else {
    return ''
  }
}) // 自定义流程编号的示例

const processBeforeTriggerEnable = ref(false)

/** 开关流程前置通知，开启时初始化请求设置 */
function handleProcessBeforeTriggerEnableChange(val: boolean | string | number) {
  if (val) {
    modelData.value.processBeforeTriggerSetting = {
      url: '',
      header: [],
      body: [],
      response: []
    }
  } else {
    modelData.value.processBeforeTriggerSetting = null
  }
}

const processAfterTriggerEnable = ref(false)

/** 开关流程后置通知，开启时初始化请求设置 */
function handleProcessAfterTriggerEnableChange(val: boolean | string | number) {
  if (val) {
    modelData.value.processAfterTriggerSetting = {
      url: '',
      header: [],
      body: [],
      response: []
    }
  } else {
    modelData.value.processAfterTriggerSetting = null
  }
}

const taskBeforeTriggerEnable = ref(false)

/** 开关任务前置通知，开启时初始化请求设置 */
function handleTaskBeforeTriggerEnableChange(val: boolean | string | number) {
  if (val) {
    modelData.value.taskBeforeTriggerSetting = {
      url: '',
      header: [],
      body: [],
      response: []
    }
  } else {
    modelData.value.taskBeforeTriggerSetting = null
  }
}

const taskAfterTriggerEnable = ref(false)

/** 开关任务后置通知，开启时初始化请求设置 */
function handleTaskAfterTriggerEnableChange(val: boolean | string | number) {
  if (val) {
    modelData.value.taskAfterTriggerSetting = {
      url: '',
      header: [],
      body: [],
      response: []
    }
  } else {
    modelData.value.taskAfterTriggerSetting = null
  }
}

const formFields = ref<Array<{ field: string; title: string }>>([]) // 已解析表单字段
const formFieldOptions4Title = computed(() => {
  let cloneFormField = formFields.value.map((item) => ({ label: item.title, value: item.field }))
  // 固定添加发起人 ID 字段
  cloneFormField.unshift({
    label: '流程名称',
    value: ProcessVariableEnum.PROCESS_DEFINITION_NAME
  })
  cloneFormField.unshift({
    label: '发起时间',
    value: ProcessVariableEnum.START_TIME
  })
  cloneFormField.unshift({
    label: '发起人',
    value: ProcessVariableEnum.START_USER_ID
  })
  return cloneFormField
}) // 标题设置可选的字段：流程变量 + 表单字段
const formFieldOptions4Summary = computed(() =>
  formFields.value.map((item) => ({ label: item.title, value: item.field }))
)

const unParsedFormFields = ref<string[]>([])
/** 暴露给子组件 HttpRequestSetting 使用 */
provide('formFields', unParsedFormFields)
provide('formFieldsObj', formFields)

/** 兼容以前未配置更多设置的流程 */
function initData() {
  if (!modelData.value.processIdRule) {
    modelData.value.processIdRule = {
      enable: false,
      prefix: '',
      infix: '',
      postfix: '',
      length: 5
    }
  }
  if (!modelData.value.autoApprovalType) {
    modelData.value.autoApprovalType = BpmAutoApproveType.NONE
  }
  if (!modelData.value.titleSetting) {
    modelData.value.titleSetting = {
      enable: false,
      title: ''
    }
  }
  if (!modelData.value.summarySetting) {
    modelData.value.summarySetting = {
      enable: false,
      summary: []
    }
  }
  if (modelData.value.processBeforeTriggerSetting) {
    processBeforeTriggerEnable.value = true
  }
  if (modelData.value.processAfterTriggerSetting) {
    processAfterTriggerEnable.value = true
  }
  if (modelData.value.taskBeforeTriggerSetting) {
    taskBeforeTriggerEnable.value = true
  }
  if (modelData.value.taskAfterTriggerSetting) {
    taskAfterTriggerEnable.value = true
  }
  if (modelData.value.allowWithdrawTask) {
    modelData.value.allowWithdrawTask = false
  }
  if (!modelData.value.printTemplateSetting) {
    modelData.value.printTemplateSetting = {
      enable: false
    }
  }
}

watch(
  () => modelData.value.formId,
  async (newFormId) => {
    if (newFormId && modelData.value.formType === BpmModelFormType.NORMAL) {
      const data = await getForm(newFormId)
      const result: Array<{ field: string; title: string }> = []
      if (data.fields) {
        unParsedFormFields.value = data.fields
        data.fields.forEach((fieldStr: string) => {
          parseFormFields(JSON.parse(fieldStr), result)
        })
      }
      formFields.value = result
    } else {
      formFields.value = []
      unParsedFormFields.value = []
    }
  },
  { immediate: true }
)

const defaultTemplate =
  '<p style="text-align: center;"><span data-w-e-type="mention" data-w-e-is-void="" data-w-e-is-inline="" data-value="流程名称" data-info="%7B%22id%22%3A%22processName%22%7D">@流程名称</span></p><p style="text-align: right;">打印人：<span data-w-e-type="mention" data-w-e-is-void="" data-w-e-is-inline="" data-value="打印人" data-info="%7B%22id%22%3A%22printUser%22%7D">@打印人</span></p><p style="text-align: right;">流程编号：<span data-w-e-type="mention" data-w-e-is-void="" data-w-e-is-inline="" data-value="流程编号" data-info="%7B%22id%22%3A%22processNum%22%7D">@流程编号</span> &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp;打印时间：<span data-w-e-type="mention" data-w-e-is-void="" data-w-e-is-inline="" data-value="打印时间" data-info="%7B%22id%22%3A%22printTime%22%7D">@打印时间</span></p><table style="width: 100%;"><tbody><tr><td colSpan="1" rowSpan="1" width="auto">发起人</td><td colSpan="1" rowSpan="1" width="auto"><span data-w-e-type="mention" data-w-e-is-void data-w-e-is-inline data-value="发起人" data-info="%7B%22id%22%3A%22startUser%22%7D">@发起人</span></td><td colSpan="1" rowSpan="1" width="auto">发起时间</td><td colSpan="1" rowSpan="1" width="auto"><span data-w-e-type="mention" data-w-e-is-void data-w-e-is-inline data-value="发起时间" data-info="%7B%22id%22%3A%22startTime%22%7D">@发起时间</span></td></tr><tr><td colSpan="1" rowSpan="1" width="auto">所属部门</td><td colSpan="1" rowSpan="1" width="auto"><span data-w-e-type="mention" data-w-e-is-void data-w-e-is-inline data-value="发起人部门" data-info="%7B%22id%22%3A%22startUserDept%22%7D">@发起人部门</span></td><td colSpan="1" rowSpan="1" width="auto">流程状态</td><td colSpan="1" rowSpan="1" width="auto"><span data-w-e-type="mention" data-w-e-is-void data-w-e-is-inline data-value="流程状态" data-info="%7B%22id%22%3A%22processStatus%22%7D">@流程状态</span></td></tr></tbody></table><p><span data-w-e-type="process-record" data-w-e-is-void data-w-e-is-inline>流程记录</span></p>'

/** 开启自定义打印模板时，填充默认模板 */
function handlePrintTemplateEnableChange(val: boolean) {
  if (val) {
    if (!modelData.value.printTemplateSetting.template) {
      modelData.value.printTemplateSetting.template = defaultTemplate
    }
  }
}

const printTemplateRef = ref<InstanceType<typeof PrintTemplate>>()

/** 编辑打印模板 */
function handleEditPrintTemplate() {
  printTemplateRef.value?.open(modelData.value.printTemplateSetting.template)
}

/** 确认打印模板 */
function confirmPrintTemplate(template: any) {
  modelData.value.printTemplateSetting.template = template
}

defineExpose({ initData })
</script>

<template>
  <ElForm ref="formRef" :model="modelData" label-width="130px" class="mt-20px">
    <ElFormItem class="mb-20px">
      <template #label>
        <ElText size="large" tag="b">提交人权限</ElText>
      </template>
      <div class="flex flex-col">
        <ElCheckbox v-model="modelData.allowCancelRunningProcess" label="允许撤销审批中的申请" />
      </div>
    </ElFormItem>
    <ElFormItem class="mb-20px">
      <template #label>
        <ElText size="large" tag="b">审批人权限</ElText>
      </template>
      <div class="flex flex-col">
        <ElCheckbox v-model="modelData.allowWithdrawTask" label="允许审批人撤回任务" />
        <div class="ml-22px">
          <ElText type="info"> 审批人可撤回正在审批节点的前一节点 </ElText>
        </div>
      </div>
    </ElFormItem>
    <ElFormItem v-if="modelData.processIdRule" class="mb-20px">
      <template #label>
        <ElText size="large" tag="b">流程编码</ElText>
      </template>
      <div class="flex flex-col">
        <div>
          <ElInput
            v-model="modelData.processIdRule.prefix"
            class="w-130px!"
            placeholder="前缀"
            :disabled="!modelData.processIdRule.enable"
          >
            <template #prepend>
              <ElCheckbox v-model="modelData.processIdRule.enable" />
            </template>
          </ElInput>
          <ElSelect
            v-model="modelData.processIdRule.infix"
            class="w-130px! ml-5px"
            placeholder="中缀"
            :disabled="!modelData.processIdRule.enable"
          >
            <ElOption
              v-for="item in timeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
          <ElInput
            v-model="modelData.processIdRule.postfix"
            class="w-80px! ml-5px"
            placeholder="后缀"
            :disabled="!modelData.processIdRule.enable"
          />
          <ElInputNumber
            v-model="modelData.processIdRule.length"
            class="w-120px! ml-5px"
            :min="5"
            :disabled="!modelData.processIdRule.enable"
          />
        </div>
        <div class="ml-22px" v-if="modelData.processIdRule.enable">
          <ElText type="info"> 编码示例：{{ numberExample }} </ElText>
        </div>
      </div>
    </ElFormItem>
    <ElFormItem class="mb-20px">
      <template #label>
        <ElText size="large" tag="b">自动去重</ElText>
      </template>
      <div class="flex flex-col">
        <div>
          <ElText> 同一审批人在流程中重复出现时： </ElText>
        </div>
        <ElRadioGroup v-model="modelData.autoApprovalType">
          <div class="flex flex-col">
            <ElRadio
              v-for="item in AUTO_APPROVAL_TYPES"
              :key="item.value"
              :value="item.value"
              :label="item.label"
            />
          </div>
        </ElRadioGroup>
      </div>
    </ElFormItem>
    <ElFormItem v-if="modelData.titleSetting" class="mb-20px">
      <template #label>
        <ElText size="large" tag="b">标题设置</ElText>
      </template>
      <div class="flex flex-col">
        <ElRadioGroup v-model="modelData.titleSetting.enable">
          <div class="flex flex-col">
            <ElRadio :value="false"> 系统默认 <ElText type="info"> 展示流程名称 </ElText> </ElRadio>
            <ElRadio :value="true">
              自定义标题
              <ElText>
                <ElTooltip content="输入字符 '{' 即可插入表单字段" effect="light" placement="top">
                  <Icon icon="ep:question-filled" class="ml-5px" />
                </ElTooltip>
              </ElText>
            </ElRadio>
          </div>
        </ElRadioGroup>
        <ElMention
          v-if="modelData.titleSetting.enable"
          v-model="modelData.titleSetting.title"
          type="textarea"
          prefix="{"
          split="}"
          whole
          :options="formFieldOptions4Title"
          placeholder="请插入表单字段（输入 '{' 可以选择表单字段）或输入文本"
          class="w-600px!"
        />
      </div>
    </ElFormItem>
    <ElFormItem
      v-if="modelData.summarySetting && modelData.formType === BpmModelFormType.NORMAL"
      class="mb-20px"
    >
      <template #label>
        <ElText size="large" tag="b">摘要设置</ElText>
      </template>
      <div class="flex flex-col">
        <ElRadioGroup v-model="modelData.summarySetting.enable">
          <div class="flex flex-col">
            <ElRadio :value="false">
              系统默认 <ElText type="info"> 展示表单前 3 个字段 </ElText>
            </ElRadio>
            <ElRadio :value="true"> 自定义摘要 </ElRadio>
          </div>
        </ElRadioGroup>
        <ElSelect
          class="w-500px!"
          v-if="modelData.summarySetting.enable"
          v-model="modelData.summarySetting.summary"
          multiple
          placeholder="请选择要展示的表单字段"
        >
          <ElOption
            v-for="item in formFieldOptions4Summary"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </div>
    </ElFormItem>
    <ElFormItem class="mb-20px">
      <template #label>
        <ElText size="large" tag="b">流程前置通知</ElText>
      </template>
      <div class="flex flex-col w-100%">
        <div class="flex">
          <ElSwitch
            v-model="processBeforeTriggerEnable"
            @change="handleProcessBeforeTriggerEnableChange"
          />
          <div class="ml-80px">流程启动后通知</div>
        </div>
        <HttpRequestSetting
          v-if="processBeforeTriggerEnable"
          v-model:setting="modelData.processBeforeTriggerSetting"
          :responseEnable="true"
          :formItemPrefix="'processBeforeTriggerSetting'"
        />
      </div>
    </ElFormItem>
    <ElFormItem class="mb-20px">
      <template #label>
        <ElText size="large" tag="b">流程后置通知</ElText>
      </template>
      <div class="flex flex-col w-100%">
        <div class="flex">
          <ElSwitch
            v-model="processAfterTriggerEnable"
            @change="handleProcessAfterTriggerEnableChange"
          />
          <div class="ml-80px">流程结束后通知</div>
        </div>
        <HttpRequestSetting
          v-if="processAfterTriggerEnable"
          v-model:setting="modelData.processAfterTriggerSetting"
          :responseEnable="true"
          :formItemPrefix="'processAfterTriggerSetting'"
        />
      </div>
    </ElFormItem>
    <ElFormItem class="mb-20px">
      <template #label>
        <ElText size="large" tag="b">任务前置通知</ElText>
      </template>
      <div class="flex flex-col w-100%">
        <div class="flex">
          <ElSwitch
            v-model="taskBeforeTriggerEnable"
            @change="handleTaskBeforeTriggerEnableChange"
          />
          <div class="ml-80px">任务执行时通知</div>
        </div>
        <HttpRequestSetting
          v-if="taskBeforeTriggerEnable"
          v-model:setting="modelData.taskBeforeTriggerSetting"
          :responseEnable="true"
          :formItemPrefix="'taskBeforeTriggerSetting'"
        />
      </div>
    </ElFormItem>
    <ElFormItem class="mb-20px">
      <template #label>
        <ElText size="large" tag="b">任务后置通知</ElText>
      </template>
      <div class="flex flex-col w-100%">
        <div class="flex">
          <ElSwitch v-model="taskAfterTriggerEnable" @change="handleTaskAfterTriggerEnableChange" />
          <div class="ml-80px">任务结束后通知</div>
        </div>
        <HttpRequestSetting
          v-if="taskAfterTriggerEnable"
          v-model:setting="modelData.taskAfterTriggerSetting"
          :responseEnable="true"
          :formItemPrefix="'taskAfterTriggerSetting'"
        />
      </div>
    </ElFormItem>
    <ElFormItem class="mb-20px">
      <template #label>
        <ElText size="large" tag="b">自定义打印模板</ElText>
      </template>
      <div class="flex flex-col w-100%">
        <div class="flex">
          <ElSwitch
            v-model="modelData.printTemplateSetting.enable"
            @change="handlePrintTemplateEnableChange"
          />
          <ElButton
            v-if="modelData.printTemplateSetting.enable"
            class="ml-80px"
            type="primary"
            link
            @click="handleEditPrintTemplate"
          >
            编辑模板
          </ElButton>
        </div>
      </div>
    </ElFormItem>
  </ElForm>
  <PrintTemplate ref="printTemplateRef" @confirm="confirmPrintTemplate" />
</template>
