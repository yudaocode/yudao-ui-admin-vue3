<!-- 详情页侧边导航：选中项由地址决定，切换被取消时保持原样 -->
<script lang="ts" setup>
defineOptions({ name: 'SurveyDetailViewNav' })
defineProps<{
  active: string
  items: { icon: string; key: string; label: string }[]
}>()
const emit = defineEmits<{ select: [key: string] }>()
</script>

<template>
  <nav class="view-nav">
    <button
      v-for="item in items"
      :key="item.key"
      type="button"
      class="view-nav__item"
      :class="{ 'is-active': active === item.key }"
      @click="emit('select', item.key)"
    >
      <Icon :icon="item.icon" :size="15" />
      {{ item.label }}
    </button>
  </nav>
</template>

<style lang="scss" scoped>
.view-nav {
  width: 150px;
  padding: 12px 8px;
  border-right: 1px solid var(--el-border-color-lighter);
  flex: none;

  &__item {
    display: flex;
    width: 100%;
    height: 36px;
    padding: 0 12px;
    margin-bottom: 4px;
    font-size: 14px;
    color: var(--el-text-color-regular);
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: 4px;
    align-items: center;
    gap: 8px;

    &:hover {
      background-color: var(--el-fill-color-light);
    }

    &.is-active {
      color: var(--el-color-primary);
      background-color: var(--el-color-primary-light-9);
    }
  }
}
</style>
