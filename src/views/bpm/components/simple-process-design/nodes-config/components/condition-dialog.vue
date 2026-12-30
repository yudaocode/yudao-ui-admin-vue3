<script setup lang="ts">
import type { ConditionGroup } from '../../consts'
import { BpmSimpleModeConditionTypeEnum } from '@/utils/constants'
import { cloneDeep } from '@/utils'

import { DEFAULT_CONDITION_GROUP_VALUE } from '../../consts'
import Condition from './condition.vue'
defineOptions({
  name: 'ConditionDialog'
})

const condition = ref<{
  conditionType: BpmSimpleModeConditionTypeEnum
  conditionExpression?: string
  conditionGroups?: ConditionGroup
}>({
  conditionType: BpmSimpleModeConditionTypeEnum.RULE,
  conditionGroups: cloneDeep(DEFAULT_CONDITION_GROUP_VALUE)
}) // 编辑中的条件数据

const emit = defineEmits<{
  updateCondition: [condition: object]
}>()
const message = useMessage()
const dialogVisible = ref(false) // 弹窗的是否展示
const conditionRef = ref<InstanceType<typeof Condition>>() // 条件表单 Ref

/** 打开弹窗，conditionObj 非空时回显已有的条件配置 */
function open(conditionObj: any | undefined) {
  condition.value = {
    conditionType: conditionObj?.conditionType ?? BpmSimpleModeConditionTypeEnum.RULE,
    conditionExpression: conditionObj?.conditionExpression,
    conditionGroups: cloneDeep(conditionObj?.conditionGroups ?? DEFAULT_CONDITION_GROUP_VALUE)
  }
  dialogVisible.value = true
}

/** 保存条件设置 */
async function submitForm() {
  // 校验表单
  const valid = await conditionRef.value?.validate()
  if (!valid) {
    message.warning('请完善条件规则')
    return
  }
  dialogVisible.value = false
  // 设置完的条件传递给父组件
  emit('updateCondition', condition.value)
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="条件配置" width="600px" :fullscreen="false">
    <div class="h-410px">
      <ElScrollbar wrap-class="h-full">
        <Condition ref="conditionRef" v-model="condition" />
      </ElScrollbar>
    </div>
    <template #footer>
      <ElButton type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
