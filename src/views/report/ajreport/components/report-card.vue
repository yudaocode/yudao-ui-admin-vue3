<script lang="ts" setup>
/**
 * AJ 报表的列表卡片：大屏、数据报表、打印模板三个列表共用同一种卡片结构。
 * 只管外观：封面（图片或图标）、名称、编码、勾选框；标签、补充信息、操作按钮由父页面用插槽放进来，
 * 权限、跳转、弹窗都在父页面
 */
defineOptions({ name: 'ReportAjReportCard' })

const props = defineProps<{
  title: string // 名称
  code?: string // 编码
  icon: string // 没有封面图、封面图加载失败时显示的图标
  coverUrl?: string // 封面图地址
  checkable?: boolean // 是否显示勾选框（批量操作用）
  checked?: boolean // 是否已勾选
}>()

const emit = defineEmits<{ 'update:checked': [value: boolean] }>()

/** 封面图加载失败：换回图标；地址变了重新尝试 */
const coverFailed = ref(false)
watch(
  () => props.coverUrl,
  () => (coverFailed.value = false)
)
</script>

<template>
  <div
    class="flex flex-col overflow-hidden border rounded-6px border-solid bg-[var(--el-bg-color)] transition-shadow duration-200 hover:[box-shadow:var(--el-box-shadow-light)]"
    :class="
      checked ? 'border-[var(--el-color-primary)]' : 'border-[var(--el-border-color-lighter)]'
    "
  >
    <!-- 封面：有封面图时显示图片，没有或加载失败时显示图标 -->
    <div
      class="relative h-140px flex items-center justify-center bg-[var(--el-fill-color-light)] text-[var(--el-text-color-placeholder)]"
    >
      <img
        v-if="coverUrl && !coverFailed"
        class="h-full w-full object-cover"
        :src="coverUrl"
        :alt="title"
        loading="lazy"
        @error="coverFailed = true"
      />
      <Icon v-else :icon="icon" :size="48" />
      <el-checkbox
        v-if="checkable"
        class="!absolute left-10px top-4px"
        :model-value="checked"
        :aria-label="`选择 ${title}`"
        @update:model-value="(value) => emit('update:checked', !!value)"
      />
    </div>
    <!-- 信息 -->
    <div class="min-w-0 flex-1 px-14px py-10px">
      <div class="flex items-center gap-8px">
        <div
          class="min-w-0 flex-1 truncate text-15px text-[var(--el-text-color-primary)]"
          :title="title"
        >
          {{ title }}
        </div>
        <slot name="tags"></slot>
      </div>
      <div
        v-if="code"
        class="mt-4px truncate text-12px text-[var(--el-text-color-secondary)]"
        :title="code"
      >
        {{ code }}
      </div>
      <div class="mt-4px text-12px text-[var(--el-text-color-secondary)] leading-18px">
        <slot></slot>
      </div>
    </div>
    <!-- 操作：由父页面按权限放按钮；一个都没有时不占位 -->
    <div
      class="report-card__actions flex items-center justify-around border-t border-t-solid border-t-[var(--el-border-color-lighter)] px-8px py-6px"
    >
      <slot name="actions"></slot>
    </div>
  </div>
</template>

<style scoped>
.report-card__actions:empty {
  display: none;
}
</style>
