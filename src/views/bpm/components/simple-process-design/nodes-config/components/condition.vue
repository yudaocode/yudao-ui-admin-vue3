<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import {
  BpmModelFormType,
  BpmSimpleModeConditionTypeEnum,
  ProcessVariableEnum
} from '@/utils/constants'
import { cloneDeep } from '@/utils'

import {
  COMPARISON_OPERATORS,
  CONDITION_CONFIG_TYPES,
  DEFAULT_CONDITION_GROUP_VALUE
} from '../../consts'
import { useFormFieldsAndStartUser } from '../../node'

const props = defineProps<{
  modelValue: Record<string, any>
}>()
const emit = defineEmits<{
  'update:modelValue': [newValue: Record<string, any>]
}>()
const condition = computed({
  get() {
    return props.modelValue
  },
  set(newValue) {
    emit('update:modelValue', newValue)
  }
})

const formType = inject<Ref<number>>('formType') // 表单类型

const isCustomForm = computed(() => formType?.value === BpmModelFormType.CUSTOM) // 是否业务表单

const fieldOptions = useFormFieldsAndStartUser() // 条件规则可选字段

const conditionFieldOptions = computed(() => {
  if (isCustomForm.value) {
    return fieldOptions.filter((field) => field.field === ProcessVariableEnum.START_USER_ID)
  }
  return fieldOptions
}) // 业务表单仅提供发起人选项，其它字段可手工输入

// 表单校验规则
const formRules = reactive({
  conditionType: [{ required: true, message: '配置方式不能为空', trigger: 'blur' }],
  conditionExpression: [{ required: true, message: '条件表达式不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>() // 表单 Ref

/** 切换条件配置方式 */
function changeConditionType() {
  if (condition.value.conditionType === BpmSimpleModeConditionTypeEnum.RULE) {
    if (!condition.value.conditionGroups) {
      condition.value.conditionGroups = cloneDeep(DEFAULT_CONDITION_GROUP_VALUE)
    }
  }
}

/** 删除条件组 */
function deleteConditionGroup(conditions, index) {
  conditions.splice(index, 1)
}

/** 删除条件规则 */
function deleteConditionRule(condition, index) {
  condition.rules.splice(index, 1)
}

/** 添加条件规则 */
function addConditionRule(condition, index) {
  const rule = {
    opCode: '==',
    leftSide: '',
    rightSide: ''
  }
  condition.rules.splice(index + 1, 0, rule)
}

/** 添加条件组 */
function addConditionGroup(conditions) {
  const condition = {
    and: true,
    rules: [
      {
        opCode: '==',
        leftSide: '',
        rightSide: ''
      }
    ]
  }
  conditions.push(condition)
}

/** 校验条件表单 */
async function validate() {
  return (await formRef.value?.validate(() => undefined)) ?? false
}

defineExpose({ validate })
</script>

<template>
  <el-form ref="formRef" :model="condition" :rules="formRules" label-position="top">
    <el-form-item label="配置方式" prop="conditionType">
      <el-radio-group v-model="condition.conditionType" @change="changeConditionType">
        <el-radio
          v-for="(dict, indexConditionType) in CONDITION_CONFIG_TYPES"
          :key="indexConditionType"
          :value="dict.value"
          :label="dict.value"
        >
          {{ dict.label }}
        </el-radio>
      </el-radio-group>
    </el-form-item>
    <el-form-item
      v-if="
        condition.conditionType === BpmSimpleModeConditionTypeEnum.RULE && condition.conditionGroups
      "
      label="条件规则"
    >
      <div class="condition-group-tool">
        <div class="flex items-center">
          <div class="mr-4">条件组关系</div>
          <el-switch
            v-model="condition.conditionGroups.and"
            inline-prompt
            active-text="且"
            inactive-text="或"
          />
        </div>
      </div>
      <el-space direction="vertical" :spacer="condition.conditionGroups.and ? '且' : '或'">
        <el-card
          class="condition-group"
          style="width: 530px"
          v-for="(equation, cIdx) in condition.conditionGroups.conditions"
          :key="cIdx"
        >
          <div
            class="condition-group-delete"
            v-if="condition.conditionGroups.conditions.length > 1"
          >
            <Icon
              color="#0089ff"
              icon="ep:circle-close-filled"
              :size="18"
              @click="deleteConditionGroup(condition.conditionGroups.conditions, cIdx)"
            />
          </div>
          <template #header>
            <div class="flex items-center justify-between">
              <div>条件组</div>
              <div class="flex">
                <div class="mr-4">规则关系</div>
                <el-switch
                  v-model="equation.and"
                  inline-prompt
                  active-text="且"
                  inactive-text="或"
                />
              </div>
            </div>
          </template>

          <div class="flex pt-2" v-for="(rule, rIdx) in equation.rules" :key="rIdx">
            <div class="mr-2">
              <el-form-item
                :prop="`conditionGroups.conditions.${cIdx}.rules.${rIdx}.leftSide`"
                :rules="{
                  required: true,
                  message: '左值不能为空',
                  trigger: 'change'
                }"
              >
                <el-select
                  style="width: 160px"
                  v-model="rule.leftSide"
                  clearable
                  filterable
                  :allow-create="isCustomForm"
                  :default-first-option="isCustomForm"
                  :placeholder="isCustomForm ? '请选择或输入字段' : '请选择字段'"
                >
                  <el-option
                    v-for="(field, fIdx) in conditionFieldOptions"
                    :key="fIdx"
                    :label="field.title"
                    :value="field.field"
                    :disabled="!field.required"
                  >
                    <el-tooltip
                      content="表单字段非必填时不能作为流程分支条件"
                      effect="dark"
                      placement="right-start"
                      v-if="!field.required"
                    >
                      <span>{{ field.title }}</span>
                    </el-tooltip>
                  </el-option>
                </el-select>
              </el-form-item>
            </div>
            <div class="mr-2">
              <el-select v-model="rule.opCode" style="width: 100px">
                <el-option
                  v-for="operator in COMPARISON_OPERATORS"
                  :key="operator.value"
                  :label="operator.label"
                  :value="operator.value"
                />
              </el-select>
            </div>
            <div class="mr-2">
              <el-form-item
                :prop="`conditionGroups.conditions.${cIdx}.rules.${rIdx}.rightSide`"
                :rules="{
                  required: true,
                  message: '右值不能为空',
                  trigger: 'blur'
                }"
              >
                <el-input v-model="rule.rightSide" style="width: 160px" />
              </el-form-item>
            </div>
            <div class="mr-1 flex items-center" v-if="equation.rules.length > 1">
              <Icon icon="ep:delete" :size="18" @click="deleteConditionRule(equation, rIdx)" />
            </div>
            <div class="flex items-center">
              <Icon icon="ep:plus" :size="18" @click="addConditionRule(equation, rIdx)" />
            </div>
          </div>
        </el-card>
      </el-space>
      <div title="添加条件组" class="mt-4 cursor-pointer">
        <Icon
          color="#0089ff"
          icon="ep:plus"
          :size="24"
          @click="addConditionGroup(condition.conditionGroups?.conditions)"
        />
      </div>
    </el-form-item>
    <el-form-item
      v-if="condition.conditionType === BpmSimpleModeConditionTypeEnum.EXPRESSION"
      label="条件表达式"
      prop="conditionExpression"
    >
      <el-input
        type="textarea"
        v-model="condition.conditionExpression"
        clearable
        style="width: 100%"
      />
    </el-form-item>
  </el-form>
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
