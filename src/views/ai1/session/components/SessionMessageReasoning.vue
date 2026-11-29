<!-- AI 会话消息的思考过程：思考时展开，结束后自动收起一次，之后由用户点击切换 -->
<template>
  <div v-if="reasoning">
    <el-button
      text
      type="info"
      size="small"
      class="session-process-toggle"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <Icon
        icon="ep:arrow-right"
        :size="11"
        class="mr-4px transition-transform duration-200"
        :class="{ 'rotate-90': expanded }"
      />
      {{ active ? '思考中' : '思考过程' }}
    </el-button>
    <div
      v-show="expanded"
      class="session-process-detail whitespace-pre-wrap break-words"
      v-text="reasoning"
    ></div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'AiSessionMessageReasoning' })

const props = withDefaults(
  defineProps<{
    reasoning?: string // 思考过程
    active?: boolean // 是否正在思考
  }>(),
  { reasoning: '', active: false }
)

const expanded = ref(props.active) // 当前是否展开；历史消息默认收起

/** 思考结束时，自动收起一次 */
watch(
  () => props.active,
  (active) => {
    if (!active) {
      expanded.value = false
    }
  }
)
</script>
