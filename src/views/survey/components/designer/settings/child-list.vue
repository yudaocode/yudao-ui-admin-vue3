<!-- 子表单的子题：增删、排序、题型与各自的设置 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import VueDraggable from 'vuedraggable'

import {
  createQuestion,
  getQuestionTypeMeta,
  SURVEY_DYNAMIC_OPTION_TYPES,
  SURVEY_MAX_SUBFORM_CHILDREN,
  SURVEY_SUBFORM_CHILD_TYPES
} from '@/views/survey/components/schema'

import PlainInput from '../common/plain-input.vue'
import { useDesigner } from '../composables/use-designer'
import { convertQuestion, mapList, patchObject } from '../utils'
import OptionSource from './option-source.vue'
import PropFields from './prop-fields.vue'

defineOptions({ name: 'SurveyDesignerChildList' })

const props = defineProps<{
  question: SurveyQuestion // 子表单
}>()

const { editQuestion } = useDesigner()

const expandedKey = ref<string>() // 展开设置的子题

const children = computed(() => props.question.children ?? [])

/** 提交子题，返回是否已应用；子题被引用时需要用户确认 */
function change(list: SurveyQuestion[], input = false): Promise<boolean> {
  return editQuestion(patchObject(props.question, { children: list }), input)
}

/** 替换子题；切换为答案形状不同的题型时 Key 会变化，因此按原 Key 查找 */
function handleReplace(key: string, child: SurveyQuestion, input = false): Promise<boolean> {
  return change(
    mapList(children.value, (item) => (item.key === key ? child : item)),
    input
  )
}

/** 添加子题 */
async function handleAdd(type: string) {
  const child = createQuestion(type)
  if (await change([...children.value, child])) {
    expandedKey.value = child.key
  }
}

/** 切换子题题型 */
async function handleTypeChange(child: SurveyQuestion, type: string) {
  const next = convertQuestion(child, type)
  if (await handleReplace(child.key, next)) {
    expandedKey.value = next.key
  }
}

/** 移除子题，至少保留 1 个 */
function handleRemove(key: string) {
  if (children.value.length > 1) {
    change(children.value.filter((child) => child.key !== key))
  }
}
</script>

<template>
  <div class="w-full">
    <VueDraggable
      :model-value="children"
      item-key="key"
      handle=".child-list__handle"
      :animation="150"
      @update:model-value="(value: SurveyQuestion[]) => change(value)"
    >
      <template #item="{ element }: { element: SurveyQuestion }">
        <div
          class="mb-6px border border-[var(--el-border-color-lighter)] rounded-4px border-solid p-8px"
        >
          <div class="flex items-center gap-6px">
            <span
              class="child-list__handle inline-flex cursor-grab text-[var(--el-text-color-placeholder)]"
              title="拖动排序"
            >
              <Icon icon="ic:round-drag-indicator" :size="16" />
            </span>
            <PlainInput
              :model-value="element.title"
              placeholder="子题标题"
              class="min-w-0 flex-1"
              @update:model-value="
                (title) => handleReplace(element.key, patchObject(element, { title }), true)
              "
            />
            <ElButton
              link
              title="子题设置"
              aria-label="子题设置"
              :aria-expanded="expandedKey === element.key"
              @click="expandedKey = expandedKey === element.key ? undefined : element.key"
            >
              <Icon :icon="expandedKey === element.key ? 'ep:arrow-up' : 'ep:arrow-down'" />
            </ElButton>
            <ElButton
              link
              title="删除子题"
              aria-label="删除子题"
              class="!ml-0"
              :disabled="children.length <= 1"
              @click="handleRemove(element.key)"
            >
              <Icon icon="ep:close" />
            </ElButton>
          </div>
          <div v-if="expandedKey === element.key" class="mt-8px">
            <ElFormItem label="题型">
              <ElSelect
                :model-value="element.type"
                class="!w-full"
                @change="(type) => handleTypeChange(element, type)"
              >
                <ElOption
                  v-for="type in SURVEY_SUBFORM_CHILD_TYPES"
                  :key="type"
                  :label="getQuestionTypeMeta(type)?.name"
                  :value="type"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem label="必填">
              <ElSwitch
                :model-value="!!element.required"
                @change="
                  (value) => handleReplace(element.key, patchObject(element, { required: !!value }))
                "
              />
            </ElFormItem>
            <ElFormItem v-if="SURVEY_DYNAMIC_OPTION_TYPES.includes(element.type)" label="选项">
              <OptionSource
                :question="element"
                :owner-key="question.key"
                :apply="(child, input) => handleReplace(element.key, child, input)"
              />
            </ElFormItem>
            <PropFields
              child
              :question="element"
              @change="(child, input) => handleReplace(element.key, child, input)"
            />
          </div>
        </div>
      </template>
    </VueDraggable>
    <ElDropdown
      trigger="click"
      max-height="300px"
      :disabled="children.length >= SURVEY_MAX_SUBFORM_CHILDREN"
      @command="handleAdd"
    >
      <ElButton
        link
        type="primary"
        :disabled="children.length >= SURVEY_MAX_SUBFORM_CHILDREN"
        :title="`最多 ${SURVEY_MAX_SUBFORM_CHILDREN} 个子题`"
      >
        <Icon icon="ep:plus" class="mr-2px" />添加子题
      </ElButton>
      <template #dropdown>
        <ElDropdownMenu>
          <ElDropdownItem v-for="type in SURVEY_SUBFORM_CHILD_TYPES" :key="type" :command="type">
            {{ getQuestionTypeMeta(type)?.name }}
          </ElDropdownItem>
        </ElDropdownMenu>
      </template>
    </ElDropdown>
  </div>
</template>
