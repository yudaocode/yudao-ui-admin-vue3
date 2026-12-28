<script lang="ts" setup>
import type { PerformanceHandlerStageVO } from '@/api/hrm/performance/plan'
import { HrmEmployeeSelect } from '@/views/hrm/employee/components'
import { HrmPerformanceRaterLevelSelect } from '@/views/hrm/performance/components'
import { HrmPerformanceHandlerTypeOptions, HrmPerformanceRaterType } from '@/utils/constants'

defineOptions({ name: 'HrmPerformancePlanHandlerStageForm' })

const props = withDefaults(
  defineProps<{
    modelValue: PerformanceHandlerStageVO[]
    disabled?: boolean
  }>(),
  {
    disabled: false
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: PerformanceHandlerStageVO[]]
}>()

/** 新增处理阶段 */
function addStage() {
  emit('update:modelValue', [
    ...props.modelValue,
    { type: HrmPerformanceRaterType.SUPERIOR, level: 1 }
  ])
}

/** 删除处理阶段 */
function removeStage(index: number) {
  emit(
    'update:modelValue',
    props.modelValue.filter((_, stageIndex) => stageIndex !== index)
  )
}

/** 处理人类型变化操作 */
function handleHandlerTypeChange(stage: PerformanceHandlerStageVO) {
  stage.level =
    stage.type === HrmPerformanceRaterType.SUPERIOR ||
    stage.type === HrmPerformanceRaterType.DEPT_LEADER
      ? 1
      : undefined
  stage.employeeId = undefined
}
</script>

<template>
  <div class="w-full">
    <ElTable :data="modelValue" border>
      <ElTableColumn label="处理人" min-width="150">
        <template #default="scope">
          <ElSelect
            v-model="scope.row.type"
            class="!w-1/1"
            placeholder="请选择处理人"
            :disabled="disabled"
            @change="handleHandlerTypeChange(scope.row)"
          >
            <ElOption
              v-for="item in HrmPerformanceHandlerTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </template>
      </ElTableColumn>
      <ElTableColumn label="处理人范围" min-width="220">
        <template #default="scope">
          <HrmPerformanceRaterLevelSelect
            v-if="
              scope.row.type === HrmPerformanceRaterType.SUPERIOR ||
              scope.row.type === HrmPerformanceRaterType.DEPT_LEADER
            "
            v-model="scope.row.level"
            class="!w-1/1"
            :rater-type="scope.row.type"
            :disabled="disabled"
          />
          <HrmEmployeeSelect
            v-else
            v-model="scope.row.employeeId"
            placeholder="请选择处理员工"
            :disabled="disabled"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="72">
        <template #default="scope">
          <ElButton
            link
            type="danger"
            title="删除处理节点"
            :disabled="disabled || modelValue.length <= 1"
            @click="removeStage(scope.$index)"
          >
            <Icon icon="ep:delete" />
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <ElButton
      class="mt-12px"
      plain
      :disabled="disabled || modelValue.length >= 3"
      @click="addStage"
    >
      <Icon icon="ep:plus" class="mr-5px" />新增处理节点
    </ElButton>
  </div>
</template>
