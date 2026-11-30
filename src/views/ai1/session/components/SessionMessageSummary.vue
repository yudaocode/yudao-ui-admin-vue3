<!-- AI 会话的上下文摘要卡：较早的对话整理成的摘要；默认折叠，展开、收起只影响显示 -->
<template>
  <div
    class="w-full overflow-hidden border border-[var(--el-border-color-lighter)] rounded-8px border-solid bg-[var(--el-fill-color-lighter)]"
  >
    <button
      type="button"
      class="w-full flex cursor-pointer items-center border-none bg-transparent px-12px py-8px text-13px text-[var(--el-text-color-regular)]"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <Icon
        icon="ep:arrow-right"
        :size="11"
        class="mr-6px transition-transform duration-200"
        :class="{ 'rotate-90': expanded }"
      />
      <span>上下文摘要</span>
      <span class="ml-auto text-12px text-[var(--el-color-primary)]">
        {{ expanded ? '收起' : '展开' }}
      </span>
    </button>
    <div
      v-show="expanded"
      class="whitespace-pre-wrap break-words border-0 border-t border-[var(--el-border-color-lighter)] border-solid px-12px py-10px text-13px leading-[1.7] text-[var(--el-text-color-regular)]"
      v-text="text"
    ></div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'AiSessionMessageSummary' })

defineProps<{
  text?: string // 摘要正文
}>()

const expanded = ref(false) // 是否展开，默认折叠
</script>
