<script setup lang="ts">
import { SimpleFlowNode } from '../consts'
import { BpmSimpleModeConditionTypeEnum } from '@/utils/constants'
import { getDefaultConditionNodeName } from '../utils'
import { useFormFieldsAndStartUser, getConditionShowText } from '../node'
import Condition from './components/condition.vue'
import { cloneDeep } from '@/utils'

defineOptions({
  name: 'ConditionNodeConfig'
})
const props = defineProps({
  conditionNode: {
    type: Object as () => SimpleFlowNode,
    required: true
  },
  nodeIndex: {
    type: Number,
    required: true
  }
})
const settingVisible = ref(false)
const currentNode = ref<SimpleFlowNode>(props.conditionNode)
const condition = ref<any>({
  conditionType: BpmSimpleModeConditionTypeEnum.RULE, // 设置默认值
  conditionExpression: '',
  conditionGroups: {
    and: true,
    conditions: [
      {
        and: true,
        rules: [
          {
            opCode: '==',
            leftSide: '',
            rightSide: ''
          }
        ]
      }
    ]
  }
})
function open() {
  // 如果有已存在的配置则使用，否则使用默认值
  if (currentNode.value.conditionSetting) {
    condition.value = cloneDeep(currentNode.value.conditionSetting)
  } else {
    // 重置为默认值
    condition.value = {
      conditionType: BpmSimpleModeConditionTypeEnum.RULE,
      conditionExpression: '',
      conditionGroups: {
        and: true,
        conditions: [
          {
            and: true,
            rules: [
              {
                opCode: '==',
                leftSide: '',
                rightSide: ''
              }
            ]
          }
        ]
      }
    }
  }
  settingVisible.value = true
}

watch(
  () => props.conditionNode,
  (newValue) => {
    currentNode.value = newValue
  }
)
// 显示名称输入框
const showInput = ref(false)

function clickIcon() {
  showInput.value = true
}

/** 输入框失去焦点 */
function blurEvent() {
  showInput.value = false
  currentNode.value.name =
    currentNode.value.name ||
    getDefaultConditionNodeName(props.nodeIndex, currentNode.value?.conditionSetting?.defaultFlow)
}

/** 关闭 */
function closeDrawer() {
  settingVisible.value = false
}

async function handleClose(done: (cancel?: boolean) => void) {
  const isSuccess = await saveConfig()
  if (!isSuccess) {
    done(true) // 传入 true 阻止关闭
  } else {
    done()
  }
}

/** 保存配置 */
const fieldOptions = useFormFieldsAndStartUser() // 流程表单字段和发起人字段
const conditionRef = ref<InstanceType<typeof Condition>>()
async function saveConfig() {
  if (!currentNode.value.conditionSetting?.defaultFlow) {
    // 校验表单
    if (!conditionRef.value) return false
    const valid = await conditionRef.value.validate()
    if (!valid) return false
    const showText = getConditionShowText(
      condition.value?.conditionType,
      condition.value?.conditionExpression,
      condition.value.conditionGroups,
      fieldOptions
    )
    if (!showText) {
      return false
    }
    currentNode.value.showText = showText
    // 使用 cloneDeep 进行深拷贝
    currentNode.value.conditionSetting = cloneDeep({
      ...currentNode.value.conditionSetting,
      conditionType: condition.value?.conditionType,
      conditionExpression:
        condition.value?.conditionType === BpmSimpleModeConditionTypeEnum.EXPRESSION
          ? condition.value?.conditionExpression
          : undefined,
      conditionGroups:
        condition.value?.conditionType === BpmSimpleModeConditionTypeEnum.RULE
          ? condition.value?.conditionGroups
          : undefined
    })
  }
  settingVisible.value = false
  return true
}

/** 供父组件打开抽屉 */
defineExpose({ open })
</script>

<template>
  <el-drawer
    :append-to-body="true"
    v-model="settingVisible"
    :show-close="false"
    :size="588"
    :before-close="handleClose"
  >
    <template #header>
      <div class="config-header">
        <input
          v-if="showInput"
          type="text"
          class="config-editable-input"
          @blur="blurEvent()"
          v-mountedFocus
          v-model="currentNode.name"
          :placeholder="currentNode.name"
        />
        <div v-else class="node-name">
          {{ currentNode.name }}
          <Icon class="ml-1" icon="ep:edit-pen" :size="16" @click="clickIcon()" />
        </div>

        <div class="divide-line"></div>
      </div>
    </template>
    <div>
      <div class="mb-3 font-size-16px" v-if="currentNode.conditionSetting?.defaultFlow">
        未满足其它条件时，将进入此分支（该分支不可编辑和删除）
      </div>
      <div v-else>
        <Condition ref="conditionRef" v-model="condition" />
      </div>
    </div>
    <template #footer>
      <el-divider />
      <div>
        <el-button type="primary" @click="saveConfig">确 定</el-button>
        <el-button @click="closeDrawer">取 消</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<style lang="scss" scoped>
.condition-group-tool {
  display: flex;
  justify-content: space-between;
  width: 500px;
  margin-bottom: 20px;
}

.condition-group {
  position: relative;

  &:hover {
    border-color: #0089ff;

    .condition-group-delete {
      opacity: 1;
    }
  }

  .condition-group-delete {
    position: absolute;
    top: 0;
    left: 0;
    display: flex;
    cursor: pointer;
    opacity: 0;
  }
}

::v-deep(.el-card__header) {
  padding: 8px var(--el-card-padding);
  border-bottom: 1px solid var(--el-card-border-color);
  box-sizing: border-box;
}
</style>
