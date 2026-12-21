<script setup lang="ts">
import type { IotSceneRuleSaveReqVO } from '@/api/iot/rule/scene'

import { useVModel } from '@vueuse/core'

import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'BasicInfoSection' })

const props = defineProps<{
  modelValue: IotSceneRuleSaveReqVO // 场景联动规则表单数据
  rules?: any // 表单校验规则
}>()
const emit = defineEmits<{
  'update:modelValue': [value: IotSceneRuleSaveReqVO]
}>()

const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <ElCard class="border border-[var(--el-border-color-light)] rounded-8px mb-10px" shadow="never">
    <template #header>
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-8px">
          <Icon icon="ep:info-filled" class="text-[var(--el-color-primary)] text-18px" />
          <span class="text-16px font-600 text-[var(--el-text-color-primary)]">基础信息</span>
        </div>
        <div class="flex items-center gap-8px">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="formData.status" />
        </div>
      </div>
    </template>

    <div class="p-0">
      <ElRow :gutter="24" class="mb-24px">
        <ElCol :span="12">
          <ElFormItem label="场景名称" prop="name" required>
            <ElInput
              v-model="formData.name"
              placeholder="请输入场景名称"
              maxlength="50"
              show-word-limit
              clearable
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="场景状态" prop="status" required>
            <ElRadioGroup v-model="formData.status">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :label="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="场景描述" prop="description">
        <ElInput
          v-model="formData.description"
          type="textarea"
          placeholder="请输入场景描述（可选）"
          :rows="3"
          maxlength="200"
          show-word-limit
          resize="none"
        />
      </ElFormItem>
    </div>
  </ElCard>
</template>

<style scoped>
:deep(.el-form-item) {
  margin-bottom: 20px;
}

:deep(.el-form-item:last-child) {
  margin-bottom: 0;
}
</style>
