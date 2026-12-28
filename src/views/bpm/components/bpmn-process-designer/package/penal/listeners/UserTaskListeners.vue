<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import { ElMessageBox } from 'element-plus'

import ProcessListenerDialog from '@/views/bpm/components/bpmn-process-designer/package/penal/listeners/ProcessListenerDialog.vue'

import { createListenerObject, getOtherExtensions, updateElementExtensions } from '../../utils'
import {
  initListenerForm,
  initListenerType,
  eventType,
  listenerType,
  fieldType,
  initListenerForm2
} from './utilSelf'

defineOptions({ name: 'UserTaskListeners' })

const props = defineProps({
  id: String,
  type: String
})
const prefix = inject('prefix')
const width = inject('width')
const elementListenersList = ref<any[]>([])
const listenerEventTypeObject = ref(eventType)
const listenerTypeObject = ref(listenerType)
const listenerFormModelVisible = ref(false)
const listenerForm = ref<any>({})
const fieldTypeObject = ref(fieldType)
const fieldsListOfListener = ref<any[]>([])
const listenerFieldFormModelVisible = ref(false) // 监听器 注入字段表单弹窗 显示状态
const editingListenerIndex = ref(-1) // 监听器所在下标，-1 为新增
const editingListenerFieldIndex = ref(-1) // 字段所在下标，-1 为新增
const listenerFieldForm = ref<any>({}) // 监听器 注入字段 详情表单
const bpmnElementListeners = ref()
const otherExtensionList = ref()
const listenerFormRef = ref<FormInstance>()
const listenerFieldFormRef = ref<FormInstance>()

/** 获取全局 BPMN 设计器实例 */
function bpmnInstances() {
  return (window as any)?.bpmnInstances
}

/** 加载任务监听器列表 */
function resetListenersList() {
  const instances = bpmnInstances()
  if (!instances || !instances.bpmnElement) {
    return
  }

  // 直接使用原始BPMN元素，避免Vue响应式代理问题
  const bpmnElement = instances.bpmnElement
  const businessObject = bpmnElement.businessObject

  console.log(bpmnElement, 'bpmnElement - resetListenersList')

  otherExtensionList.value =
    businessObject?.extensionElements?.values?.filter(
      (ex) => ex.$type !== `${prefix}:TaskListener`
    ) ?? [] // 保留非监听器类型的扩展属性，避免移除监听器时清空其他配置（如审批人等）。相关案例：https://gitee.com/yudaocode/yudao-ui-admin-vue3/issues/ICMSYC
  bpmnElementListeners.value =
    businessObject?.extensionElements?.values?.filter(
      (ex) => ex.$type === `${prefix}:TaskListener`
    ) ?? []
  elementListenersList.value = bpmnElementListeners.value.map((listener) =>
    initListenerType(listener)
  )
}

/** 打开监听器表单 */
function openListenerForm(listener, index?) {
  if (listener) {
    listenerForm.value = initListenerForm(listener)
    editingListenerIndex.value = index
  } else {
    listenerForm.value = {}
    editingListenerIndex.value = -1 // 标记为新增
  }
  if (listener && listener.fields) {
    fieldsListOfListener.value = listener.fields.map((field) => ({
      ...field,
      fieldType: field.string ? 'string' : 'expression'
    }))
  } else {
    fieldsListOfListener.value = []
    listenerForm.value['fields'] = []
  }
  // 打开侧边栏并清楚验证状态
  listenerFormModelVisible.value = true
  nextTick(() => {
    if (listenerFormRef.value) {
      listenerFormRef.value.clearValidate()
    }
  })
}

/** 移除监听器 */
async function removeListener(listener, index?) {
  console.log(listener, 'listener')
  try {
    await ElMessageBox.confirm('确认移除该监听器吗？', '提示', {
      confirmButtonText: '确 认',
      cancelButtonText: '取 消'
    })
  } catch {
    return
  }
  const instances = bpmnInstances()
  if (!instances || !instances.bpmnElement) {
    return
  }

  bpmnElementListeners.value.splice(index, 1)
  elementListenersList.value.splice(index, 1)
  // 保存其他配置
  otherExtensionList.value = getOtherExtensions(instances.bpmnElement, [`${prefix}:TaskListener`])
  updateElementExtensions(
    instances.bpmnElement,
    otherExtensionList.value.concat(bpmnElementListeners.value)
  )
}

/** 保存监听器 */
async function saveListenerConfig() {
  const valid = await listenerFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }

  const instances = bpmnInstances()
  if (!instances || !instances.bpmnElement) {
    return
  }

  const bpmnElement = instances.bpmnElement
  const listenerObject = createListenerObject(listenerForm.value, true, prefix)

  if (editingListenerIndex.value === -1) {
    bpmnElementListeners.value.push(listenerObject)
    elementListenersList.value.push(listenerForm.value)
  } else {
    bpmnElementListeners.value.splice(editingListenerIndex.value, 1, listenerObject)
    elementListenersList.value.splice(editingListenerIndex.value, 1, listenerForm.value)
  }
  // 保存其他配置
  otherExtensionList.value =
    bpmnElement.businessObject?.extensionElements?.values?.filter(
      (ex) => ex.$type !== `${prefix}:TaskListener`
    ) ?? []
  updateElementExtensions(bpmnElement, otherExtensionList.value.concat(bpmnElementListeners.value))
  // 4. 隐藏侧边栏
  listenerFormModelVisible.value = false
  listenerForm.value = {}
}

/** 打开监听器字段编辑弹窗 */
function openListenerFieldForm(field, index?) {
  listenerFieldForm.value = field ? JSON.parse(JSON.stringify(field)) : {}
  editingListenerFieldIndex.value = field ? index : -1
  listenerFieldFormModelVisible.value = true
  nextTick(() => {
    if (listenerFieldFormRef.value) {
      listenerFieldFormRef.value.clearValidate()
    }
  })
}

/** 保存监听器注入字段 */
async function saveListenerFiled() {
  const valid = await listenerFieldFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (editingListenerFieldIndex.value === -1) {
    fieldsListOfListener.value.push(listenerFieldForm.value)
    listenerForm.value.fields.push(listenerFieldForm.value)
  } else {
    fieldsListOfListener.value.splice(editingListenerFieldIndex.value, 1, listenerFieldForm.value)
    listenerForm.value.fields.splice(editingListenerFieldIndex.value, 1, listenerFieldForm.value)
  }
  listenerFieldFormModelVisible.value = false
  nextTick(() => {
    listenerFieldForm.value = {}
  })
}

/** 移除监听器字段 */
async function removeListenerField(field, index) {
  console.log(field, 'field')
  try {
    await ElMessageBox.confirm('确认移除该字段吗？', '提示', {
      confirmButtonText: '确 认',
      cancelButtonText: '取 消'
    })
  } catch {
    return
  }
  fieldsListOfListener.value.splice(index, 1)
  listenerForm.value.fields.splice(index, 1)
}

// 打开监听器弹窗
const processListenerDialogRef = ref<InstanceType<typeof ProcessListenerDialog>>()

/** 打开监听器选择弹窗 */
async function openProcessListenerDialog() {
  processListenerDialogRef.value?.open('task')
}

/** 添加选中的监听器 */
function selectProcessListener(listener) {
  const instances = bpmnInstances()
  if (!instances || !instances.bpmnElement) {
    return
  }

  const bpmnElement = instances.bpmnElement
  const listenerForm = initListenerForm2(listener)
  const listenerObject = createListenerObject(listenerForm, true, prefix)
  bpmnElementListeners.value.push(listenerObject)
  elementListenersList.value.push(listenerForm)

  // 保存其他配置
  otherExtensionList.value =
    bpmnElement.businessObject?.extensionElements?.values?.filter(
      (ex) => ex.$type !== `${prefix}:TaskListener`
    ) ?? []
  updateElementExtensions(bpmnElement, otherExtensionList.value.concat(bpmnElementListeners.value))
}

watch(
  () => props.id,
  (val) => {
    val &&
      val.length &&
      nextTick(() => {
        resetListenersList()
      })
  },
  { immediate: true }
)
</script>

<template>
  <div class="panel-tab__content">
    <ElTable :data="elementListenersList" size="small" border>
      <ElTableColumn label="序号" width="50px" type="index" />
      <ElTableColumn
        label="事件类型"
        min-width="80px"
        show-overflow-tooltip
        :formatter="(row) => listenerEventTypeObject[row.event]"
      />
      <ElTableColumn label="事件id" min-width="80px" prop="id" show-overflow-tooltip />
      <ElTableColumn
        label="监听器类型"
        min-width="80px"
        show-overflow-tooltip
        :formatter="(row) => listenerTypeObject[row.listenerType]"
      />
      <ElTableColumn label="操作" width="90px">
        <template #default="scope">
          <ElButton size="small" link @click="openListenerForm(scope.row, scope.$index)">
            编辑
          </ElButton>
          <ElDivider direction="vertical" />
          <ElButton
            size="small"
            link
            style="color: #ff4d4f"
            @click="removeListener(scope.row, scope.$index)"
          >
            移除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <div class="element-drawer__button">
      <ElButton size="small" type="primary" @click="openListenerForm(null)">
        <Icon icon="ep:plus" class="mr-1px" /> 添加监听器
      </ElButton>
      <ElButton type="success" size="small" @click="openProcessListenerDialog">
        <Icon icon="ep:select" class="mr-1px" /> 选择监听器
      </ElButton>
    </div>

    <!-- 监听器 编辑/创建 部分 -->
    <ElDrawer
      v-model="listenerFormModelVisible"
      title="任务监听器"
      :size="`${width}px`"
      append-to-body
      destroy-on-close
    >
      <ElForm size="small" :model="listenerForm" label-width="96px" ref="listenerFormRef">
        <ElFormItem
          label="事件类型"
          prop="event"
          :rules="{ required: true, trigger: ['blur', 'change'] }"
        >
          <ElSelect v-model="listenerForm.event">
            <ElOption
              v-for="i in Object.keys(listenerEventTypeObject)"
              :key="i"
              :label="listenerEventTypeObject[i]"
              :value="i"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem
          label="监听器ID"
          prop="id"
          :rules="{ required: true, trigger: ['blur', 'change'] }"
        >
          <ElInput v-model="listenerForm.id" clearable />
        </ElFormItem>
        <ElFormItem
          label="监听器类型"
          prop="listenerType"
          :rules="{ required: true, trigger: ['blur', 'change'] }"
        >
          <ElSelect v-model="listenerForm.listenerType">
            <ElOption
              v-for="i in Object.keys(listenerTypeObject)"
              :key="i"
              :label="listenerTypeObject[i]"
              :value="i"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem
          v-if="listenerForm.listenerType === 'classListener'"
          label="Java类"
          prop="class"
          key="listener-class"
          :rules="{ required: true, trigger: ['blur', 'change'] }"
        >
          <ElInput v-model="listenerForm.class" clearable />
        </ElFormItem>
        <ElFormItem
          v-if="listenerForm.listenerType === 'expressionListener'"
          label="表达式"
          prop="expression"
          key="listener-expression"
          :rules="{ required: true, trigger: ['blur', 'change'] }"
        >
          <ElInput v-model="listenerForm.expression" clearable />
        </ElFormItem>
        <ElFormItem
          v-if="listenerForm.listenerType === 'delegateExpressionListener'"
          label="代理表达式"
          prop="delegateExpression"
          key="listener-delegate"
          :rules="{ required: true, trigger: ['blur', 'change'] }"
        >
          <ElInput v-model="listenerForm.delegateExpression" clearable />
        </ElFormItem>
        <template v-if="listenerForm.listenerType === 'scriptListener'">
          <ElFormItem
            label="脚本格式"
            prop="scriptFormat"
            key="listener-script-format"
            :rules="{ required: true, trigger: ['blur', 'change'], message: '请填写脚本格式' }"
          >
            <ElInput v-model="listenerForm.scriptFormat" clearable />
          </ElFormItem>
          <ElFormItem
            label="脚本类型"
            prop="scriptType"
            key="listener-script-type"
            :rules="{ required: true, trigger: ['blur', 'change'], message: '请选择脚本类型' }"
          >
            <ElSelect v-model="listenerForm.scriptType">
              <ElOption label="内联脚本" value="inlineScript" />
              <ElOption label="外部脚本" value="externalScript" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem
            v-if="listenerForm.scriptType === 'inlineScript'"
            label="脚本内容"
            prop="value"
            key="listener-script"
            :rules="{ required: true, trigger: ['blur', 'change'], message: '请填写脚本内容' }"
          >
            <ElInput v-model="listenerForm.value" clearable />
          </ElFormItem>
          <ElFormItem
            v-if="listenerForm.scriptType === 'externalScript'"
            label="资源地址"
            prop="resource"
            key="listener-resource"
            :rules="{ required: true, trigger: ['blur', 'change'], message: '请填写资源地址' }"
          >
            <ElInput v-model="listenerForm.resource" clearable />
          </ElFormItem>
        </template>

        <template v-if="listenerForm.event === 'timeout'">
          <ElFormItem label="定时器类型" prop="eventDefinitionType" key="eventDefinitionType">
            <ElSelect v-model="listenerForm.eventDefinitionType">
              <ElOption label="日期" value="date" />
              <ElOption label="持续时长" value="duration" />
              <ElOption label="循环" value="cycle" />
              <ElOption label="无" value="null" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem
            v-if="!!listenerForm.eventDefinitionType && listenerForm.eventDefinitionType !== 'null'"
            label="定时器"
            prop="eventTimeDefinitions"
            key="eventTimeDefinitions"
            :rules="{ required: true, trigger: ['blur', 'change'], message: '请填写定时器配置' }"
          >
            <ElInput v-model="listenerForm.eventTimeDefinitions" clearable />
          </ElFormItem>
        </template>
      </ElForm>

      <ElDivider />
      <p class="listener-filed__title">
        <span><Icon icon="ep:menu" />注入字段：</span>
        <ElButton size="small" type="primary" @click="openListenerFieldForm(null)">
          添加字段
        </ElButton>
      </p>
      <ElTable
        :data="fieldsListOfListener"
        size="small"
        max-height="240"
        fit
        border
        style="flex: none"
      >
        <ElTableColumn label="序号" width="50px" type="index" />
        <ElTableColumn label="字段名称" min-width="100px" prop="name" />
        <ElTableColumn
          label="字段类型"
          min-width="80px"
          show-overflow-tooltip
          :formatter="(row) => fieldTypeObject[row.fieldType]"
        />
        <ElTableColumn
          label="字段值/表达式"
          min-width="100px"
          show-overflow-tooltip
          :formatter="(row) => row.string || row.expression"
        />
        <ElTableColumn label="操作" width="100px">
          <template #default="scope">
            <ElButton size="small" link @click="openListenerFieldForm(scope.row, scope.$index)">
              编辑
            </ElButton>
            <ElDivider direction="vertical" />
            <ElButton
              size="small"
              link
              style="color: #ff4d4f"
              @click="removeListenerField(scope.row, scope.$index)"
            >
              移除
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>

      <div class="element-drawer__button">
        <ElButton size="small" @click="listenerFormModelVisible = false">取 消</ElButton>
        <ElButton size="small" type="primary" @click="saveListenerConfig">保 存</ElButton>
      </div>
    </ElDrawer>

    <!-- 监听器注入字段的编辑弹窗 -->
    <ElDialog
      title="字段配置"
      v-model="listenerFieldFormModelVisible"
      width="600px"
      append-to-body
      destroy-on-close
    >
      <ElForm
        :model="listenerFieldForm"
        size="small"
        label-width="96px"
        ref="listenerFieldFormRef"
        style="height: 136px"
      >
        <ElFormItem
          label="字段名称："
          prop="name"
          :rules="{ required: true, trigger: ['blur', 'change'] }"
        >
          <ElInput v-model="listenerFieldForm.name" clearable />
        </ElFormItem>
        <ElFormItem
          label="字段类型："
          prop="fieldType"
          :rules="{ required: true, trigger: ['blur', 'change'] }"
        >
          <ElSelect v-model="listenerFieldForm.fieldType">
            <ElOption
              v-for="i in Object.keys(fieldTypeObject)"
              :key="i"
              :label="fieldTypeObject[i]"
              :value="i"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem
          v-if="listenerFieldForm.fieldType === 'string'"
          label="字段值："
          prop="string"
          key="field-string"
          :rules="{ required: true, trigger: ['blur', 'change'] }"
        >
          <ElInput v-model="listenerFieldForm.string" clearable />
        </ElFormItem>
        <ElFormItem
          v-if="listenerFieldForm.fieldType === 'expression'"
          label="表达式："
          prop="expression"
          key="field-expression"
          :rules="{ required: true, trigger: ['blur', 'change'] }"
        >
          <ElInput v-model="listenerFieldForm.expression" clearable />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton size="small" @click="listenerFieldFormModelVisible = false">取 消</ElButton>
        <ElButton size="small" type="primary" @click="saveListenerFiled">确 定</ElButton>
      </template>
    </ElDialog>
  </div>

  <!-- 选择弹窗 -->
  <ProcessListenerDialog ref="processListenerDialogRef" @select="selectProcessListener" />
</template>
