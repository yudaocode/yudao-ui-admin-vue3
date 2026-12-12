<!-- 场景联动新增和编辑表单 -->
<script setup lang="ts">
import type {
  IotSceneRuleAction,
  IotSceneRuleRespVO,
  IotSceneRuleSaveReqVO,
  IotSceneRuleTrigger
} from '@/api/iot/rule/scene'

import { useVModel } from '@vueuse/core'
import { ElMessage } from 'element-plus'

import { createSceneRule, updateSceneRule } from '@/api/iot/rule/scene'
import { CommonStatusEnum, IotRuleSceneTriggerTypeEnum } from '@/utils/constants'
import { validateActionItem, validateTriggerItem } from '@/views/iot/utils/scene-rule'

import ActionSection from './sections/action-section.vue'
import BasicInfoSection from './sections/basic-info-section.vue'
import TriggerSection from './sections/trigger-section.vue'

defineOptions({ name: 'RuleSceneForm' })

const props = defineProps<{
  modelValue: boolean // 抽屉显示状态
  ruleScene?: IotSceneRuleRespVO // 编辑的场景联动规则数据
}>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  success: []
}>()

const drawerVisible = useVModel(props, 'modelValue', emit)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}场景联动`)
const submitLoading = ref(false)
const formRef = ref()
const triggerSectionRef = ref<{
  validateAllTriggers: () => Promise<boolean>
  clearAllTriggerValidate: () => void
}>()
const actionSectionRef = ref<{
  validateAllActions: () => Promise<boolean>
  clearAllActionValidate: () => void
}>()
const formData = ref<IotSceneRuleSaveReqVO>(createDefaultFormData())
const formRules = reactive({
  name: [
    { required: true, message: '场景名称不能为空', trigger: 'blur' },
    { type: 'string', min: 1, max: 50, message: '场景名称长度应在1-50个字符之间', trigger: 'blur' }
  ],
  status: [
    { required: true, message: '场景状态不能为空', trigger: 'change' },
    {
      type: 'enum',
      enum: [CommonStatusEnum.ENABLE, CommonStatusEnum.DISABLE],
      message: '状态值必须为启用或禁用',
      trigger: 'change'
    }
  ],
  description: [
    { type: 'string', max: 200, message: '场景描述不能超过200个字符', trigger: 'blur' }
  ],
  triggers: [{ required: true, validator: validateTriggers, trigger: 'change' }],
  actions: [{ required: true, validator: validateActions, trigger: 'change' }]
})

/** 创建默认的表单数据 */
function createDefaultFormData(): IotSceneRuleSaveReqVO {
  return {
    name: '',
    description: '',
    status: CommonStatusEnum.ENABLE, // 默认启用状态
    triggers: [
      {
        type: IotRuleSceneTriggerTypeEnum.DEVICE_PROPERTY_POST,
        productId: undefined,
        deviceId: undefined,
        identifier: undefined,
        operator: undefined,
        value: undefined,
        cronExpression: undefined,
        conditionGroups: [] // 空的条件组数组
      }
    ],
    actions: []
  }
}

/** 校验触发器（兜底，与主条件 UI 规则一致） */
function validateTriggers(_rule: any, value: IotSceneRuleTrigger[]) {
  if (!value || !Array.isArray(value) || value.length === 0) {
    return Promise.reject(new Error('至少需要一个触发器'))
  }

  for (let i = 0; i < value.length; i++) {
    const error = validateTriggerItem(value[i], i)
    if (error) {
      return Promise.reject(new Error(error))
    }
  }

  return Promise.resolve()
}

/** 校验执行器 */
function validateActions(_rule: any, value: IotSceneRuleAction[]) {
  if (!value || !Array.isArray(value) || value.length === 0) {
    return Promise.reject(new Error('至少需要一个执行器'))
  }

  for (let i = 0; i < value.length; i++) {
    const error = validateActionItem(value[i], i)
    if (error) {
      return Promise.reject(new Error(error))
    }
  }

  return Promise.resolve()
}

/** 执行触发器、执行器的整体校验，不通过时提示第一条错误 */
async function checkListRule(
  validator: (rule: any, value: any) => Promise<void>,
  value: IotSceneRuleTrigger[] | IotSceneRuleAction[]
) {
  try {
    await validator(null, value)
    return true
  } catch (error) {
    ElMessage.error((error as Error).message)
    return false
  }
}

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  // 先校验各段内的表单项（错误显示在字段旁），再兜底校验整体数据（如 CRON 为空、没有执行器）
  const mainConditionValid = await triggerSectionRef.value?.validateAllTriggers?.()
  if (mainConditionValid === false) {
    return
  }
  if (!(await checkListRule(validateTriggers, formData.value.triggers))) {
    return
  }

  const actionValid = await actionSectionRef.value?.validateAllActions?.()
  if (actionValid === false) {
    return
  }
  if (!(await checkListRule(validateActions, formData.value.actions))) {
    return
  }

  submitLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateSceneRule(formData.value)
      ElMessage.success('更新成功')
    } else {
      await createSceneRule(formData.value)
      ElMessage.success('创建成功')
    }

    // 关闭抽屉并触发成功事件
    drawerVisible.value = false
    emit('success')
  } catch (error) {
    console.error('保存失败:', error)
    ElMessage.error(formData.value.id ? '更新失败' : '创建失败')
  } finally {
    submitLoading.value = false
  }
}

/** 关闭抽屉 */
function handleClose() {
  drawerVisible.value = false
}

/** 初始化表单数据 */
function initFormData() {
  if (props.ruleScene) {
    // 编辑模式：数据结构已对齐，直接使用后端数据
    formData.value = {
      ...props.ruleScene,
      // 确保触发器数组不为空
      triggers: props.ruleScene.triggers?.length
        ? props.ruleScene.triggers
        : [
            {
              type: IotRuleSceneTriggerTypeEnum.DEVICE_PROPERTY_POST,
              productId: undefined,
              deviceId: undefined,
              identifier: undefined,
              operator: undefined,
              value: undefined,
              cronExpression: undefined,
              conditionGroups: []
            }
          ],
      // 确保执行器数组不为空
      actions: props.ruleScene.actions || []
    }
  } else {
    // 新增模式：使用默认数据
    formData.value = createDefaultFormData()
  }
}

/** 抽屉打开时初始化表单数据并清理校验状态 */
watch(drawerVisible, async (visible) => {
  if (visible) {
    initFormData()
    // 重置表单验证状态
    await nextTick()
    formRef.value?.clearValidate()
    triggerSectionRef.value?.clearAllTriggerValidate?.()
    actionSectionRef.value?.clearAllActionValidate?.()
  }
})

/** 抽屉打开期间编辑数据变化时重新初始化 */
watch(
  () => props.ruleScene,
  () => {
    if (drawerVisible.value) {
      initFormData()
    }
  },
  { deep: true }
)
</script>

<template>
  <el-drawer
    v-model="drawerVisible"
    :title="title"
    size="80%"
    direction="rtl"
    :close-on-click-modal="true"
    :close-on-press-escape="false"
    @close="handleClose"
  >
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="110px">
      <!-- 基础信息配置 -->
      <BasicInfoSection v-model="formData" :rules="formRules" />
      <!-- 触发器配置 -->
      <TriggerSection ref="triggerSectionRef" v-model:triggers="formData.triggers" />
      <!-- 执行器配置 -->
      <ActionSection ref="actionSectionRef" v-model:actions="formData.actions" />
    </el-form>
    <template #footer>
      <div class="drawer-footer">
        <el-button :disabled="submitLoading" type="primary" @click="handleSubmit">
          <Icon icon="ep:check" />
          确 定
        </el-button>
        <el-button @click="handleClose">
          <Icon icon="ep:close" />
          取 消
        </el-button>
      </div>
    </template>
  </el-drawer>
</template>
