<script lang="ts" setup>
import { getSimpleProcessDefinitionList } from '@/api/bpm/definition'

defineOptions({ name: 'CallActivity' })
const props = defineProps({
  id: String,
  type: String
})
const prefix = inject('prefix')
const message = useMessage()

const formData = ref({
  processInstanceName: '',
  calledElement: '',
  inheritVariables: false,
  businessKey: '',
  inheritBusinessKey: false,
  calledElementType: 'key'
})
const inVariableList = ref()
const outVariableList = ref()
const variableType = ref()
const editingVariableIndex = ref(-1)
const variableDialogVisible = ref(false)
const varialbeFormData = ref({
  source: '',
  target: ''
})

/** 获取全局 BPMN 设计器实例 */
function bpmnInstances() {
  return (window as any)?.bpmnInstances
}

const bpmnElement = ref()
const otherExtensionList = ref()

/** 加载调用活动配置 */
function initCallActivity() {
  bpmnElement.value = bpmnInstances().bpmnElement
  console.log(bpmnElement.value.businessObject, 'callActivity')

  // 初始化所有配置项
  Object.keys(formData.value).forEach((key) => {
    formData.value[key] = bpmnElement.value.businessObject[key] ?? formData.value[key]
  })

  otherExtensionList.value = [] // 其他扩展配置
  inVariableList.value = []
  outVariableList.value = []
  // 初始化输入参数
  bpmnElement.value.businessObject?.extensionElements?.values?.forEach((ex) => {
    if (ex.$type === `${prefix}:In`) {
      inVariableList.value.push(ex)
    } else if (ex.$type === `${prefix}:Out`) {
      outVariableList.value.push(ex)
    } else {
      otherExtensionList.value.push(ex)
    }
  })

  // 默认添加
  // bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
  //   calledElementType: 'key'
  // })
}

/** 更新调用活动属性 */
function updateCallActivityAttr(attr) {
  bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
    [attr]: formData.value[attr]
  })
}

/** 打开传入或传出参数表单 */
function openVariableForm(type, data, index) {
  editingVariableIndex.value = index
  variableType.value = type
  varialbeFormData.value = index === -1 ? {} : { ...data }
  variableDialogVisible.value = true
}

/** 删除传入或传出参数 */
async function removeVariable(type, index) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  if (type === 'in') {
    inVariableList.value.splice(index, 1)
  }
  if (type === 'out') {
    outVariableList.value.splice(index, 1)
  }
  updateElementExtensions()
}

/** 保存传入或传出参数 */
function saveVariable() {
  if (editingVariableIndex.value === -1) {
    if (variableType.value === 'in') {
      inVariableList.value.push(
        bpmnInstances().moddle.create(`${prefix}:In`, { ...varialbeFormData.value })
      )
    }
    if (variableType.value === 'out') {
      outVariableList.value.push(
        bpmnInstances().moddle.create(`${prefix}:Out`, { ...varialbeFormData.value })
      )
    }
    updateElementExtensions()
  } else {
    if (variableType.value === 'in') {
      inVariableList.value[editingVariableIndex.value].source = varialbeFormData.value.source
      inVariableList.value[editingVariableIndex.value].target = varialbeFormData.value.target
    }
    if (variableType.value === 'out') {
      outVariableList.value[editingVariableIndex.value].source = varialbeFormData.value.source
      outVariableList.value[editingVariableIndex.value].target = varialbeFormData.value.target
    }
  }
  variableDialogVisible.value = false
}

/** 更新元素扩展属性 */
function updateElementExtensions() {
  const extensions = bpmnInstances().moddle.create('bpmn:ExtensionElements', {
    values: [...inVariableList.value, ...outVariableList.value, ...otherExtensionList.value]
  })
  bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
    extensionElements: extensions
  })
}

watch(
  () => props.id,
  (val) => {
    val &&
      val.length &&
      nextTick(() => {
        initCallActivity()
      })
  },
  { immediate: true }
)

/**
 * 加载已部署的流程，按流程标识去重
 *
 * 原因：simple-list 返回所有激活的流程定义，同一流程标识会有多个部署版本；而调用活动按流程标识调用，选项的 key、value 都是流程标识
 */
type ProcessDefinitionOption = { id: string; key: string; name: string }
const processDefinitionOptions = ref<ProcessDefinitionOption[]>([])

/** 初始化 */
onMounted(async () => {
  const list: ProcessDefinitionOption[] = await getSimpleProcessDefinitionList()
  processDefinitionOptions.value = [
    ...new Map((list || []).map((item) => [item.key, item])).values()
  ]
})
</script>

<template>
  <div>
    <ElForm label-width="100px">
      <ElFormItem label="实例名称" prop="processInstanceName">
        <ElInput
          v-model="formData.processInstanceName"
          clearable
          placeholder="请输入实例名称"
          @change="updateCallActivityAttr('processInstanceName')"
        />
      </ElFormItem>

      <!-- 可选择已部署的流程（流程标识），也可以手动输入，兼容表达式、历史值 -->
      <ElFormItem label="被调用流程" prop="calledElement">
        <ElSelect
          v-model="formData.calledElement"
          clearable
          filterable
          allow-create
          default-first-option
          placeholder="请选择或输入被调用流程"
          class="w-full"
          @change="updateCallActivityAttr('calledElement')"
        >
          <ElOption
            v-for="item in processDefinitionOptions"
            :key="item.key"
            :label="`${item.name}（${item.key}）`"
            :value="item.key"
          />
        </ElSelect>
      </ElFormItem>

      <ElFormItem label="继承变量" prop="inheritVariables">
        <ElSwitch
          v-model="formData.inheritVariables"
          @change="updateCallActivityAttr('inheritVariables')"
        />
      </ElFormItem>

      <ElFormItem label="继承业务键" prop="inheritBusinessKey">
        <ElSwitch
          v-model="formData.inheritBusinessKey"
          @change="updateCallActivityAttr('inheritBusinessKey')"
        />
      </ElFormItem>

      <ElFormItem v-if="!formData.inheritBusinessKey" label="业务键表达式" prop="businessKey">
        <ElInput
          v-model="formData.businessKey"
          clearable
          placeholder="请输入业务键表达式"
          @change="updateCallActivityAttr('businessKey')"
        />
      </ElFormItem>

      <ElDivider />
      <div>
        <div class="flex mb-10px">
          <ElText>输入参数</ElText>
          <ElButton
            class="ml-auto"
            type="primary"
            size="small"
            @click="openVariableForm('in', null, -1)"
          >
            <Icon icon="ep:plus" class="mr-1px" /> 添加参数
          </ElButton>
        </div>
        <ElTable :data="inVariableList" max-height="240" fit border>
          <ElTableColumn label="源" prop="source" min-width="100px" show-overflow-tooltip />
          <ElTableColumn label="目标" prop="target" min-width="100px" show-overflow-tooltip />
          <ElTableColumn label="操作" width="110px">
            <template #default="scope">
              <ElButton link @click="openVariableForm('in', scope.row, scope.$index)" size="small">
                编辑
              </ElButton>
              <ElDivider direction="vertical" />
              <ElButton
                link
                size="small"
                style="color: #ff4d4f"
                @click="removeVariable('in', scope.$index)"
              >
                移除
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
      </div>

      <ElDivider />
      <div>
        <div class="flex mb-10px">
          <ElText>输出参数</ElText>
          <ElButton
            class="ml-auto"
            type="primary"
            size="small"
            @click="openVariableForm('out', null, -1)"
          >
            <Icon icon="ep:plus" class="mr-1px" /> 添加参数
          </ElButton>
        </div>
        <ElTable :data="outVariableList" max-height="240" fit border>
          <ElTableColumn label="源" prop="source" min-width="100px" show-overflow-tooltip />
          <ElTableColumn label="目标" prop="target" min-width="100px" show-overflow-tooltip />
          <ElTableColumn label="操作" width="110px">
            <template #default="scope">
              <ElButton link @click="openVariableForm('out', scope.row, scope.$index)" size="small">
                编辑
              </ElButton>
              <ElDivider direction="vertical" />
              <ElButton
                link
                size="small"
                style="color: #ff4d4f"
                @click="removeVariable('out', scope.$index)"
              >
                移除
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
      </div>
    </ElForm>

    <!-- 添加或修改参数 -->
    <ElDialog
      v-model="variableDialogVisible"
      title="参数配置"
      width="600px"
      append-to-body
      destroy-on-close
    >
      <ElForm :model="varialbeFormData" label-width="80px" ref="varialbeFormRef">
        <ElFormItem label="源：" prop="source">
          <ElInput v-model="varialbeFormData.source" clearable />
        </ElFormItem>
        <ElFormItem label="目标：" prop="target">
          <ElInput v-model="varialbeFormData.target" clearable />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="variableDialogVisible = false">取 消</ElButton>
        <ElButton type="primary" @click="saveVariable">确 定</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<style lang="scss" scoped></style>
