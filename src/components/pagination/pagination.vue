<!-- 基于 ruoyi-vue3 的 Pagination 重构，核心是简化无用的属性，并使用 ts 重写 -->
<script lang="ts" setup>
import { computed, watchEffect } from 'vue'

import { useAppStore } from '@/store/modules/app'

defineOptions({ name: 'Pagination' })

const appStore = useAppStore()
const layoutCurrentSize = computed(() => appStore.currentSize)
const isSmall = ref<boolean>(layoutCurrentSize.value === 'small') // 全局尺寸为 small 时分页也用小号，避免样式过大
watchEffect(() => {
  isSmall.value = layoutCurrentSize.value === 'small'
})

const props = withDefaults(
  defineProps<{
    total: number // 总条目数
    page?: number // 当前页数，对应 pageNo
    limit?: number // 每页条数，对应 pageSize
    pagerCount?: number // 最大页码按钮数，超过时折叠；窄屏（< 992px）默认 5
  }>(),
  {
    page: 1,
    limit: 20,
    pagerCount: document.body.clientWidth < 992 ? 5 : 7
  }
)

const emit = defineEmits<{
  'update:page': [value: number]
  'update:limit': [value: number]
  pagination: [value: { page: number; limit: number }]
}>()
const currentPage = computed({
  get() {
    return props.page
  },
  set(val) {
    emit('update:page', val)
  }
})
const pageSize = computed({
  get() {
    return props.limit
  },
  set(val) {
    emit('update:limit', val)
  }
})

/** 切换每页条数 */
const handleSizeChange = (val) => {
  // 修改后超过最大页时，回到第 1 页
  if (currentPage.value * val > props.total) {
    currentPage.value = 1
  }
  emit('pagination', { page: currentPage.value, limit: val })
}

/** 切换页码 */
const handleCurrentChange = (val) => {
  emit('pagination', { page: val, limit: pageSize.value })
}
</script>

<template>
  <el-pagination
    v-show="total > 0"
    v-model:current-page="currentPage"
    v-model:page-size="pageSize"
    :background="true"
    :page-sizes="[10, 20, 30, 50, 100]"
    :pager-count="pagerCount"
    :total="total"
    :small="isSmall"
    class="float-right mb-15px mt-15px"
    layout="total, sizes, prev, pager, next, jumper"
    @size-change="handleSizeChange"
    @current-change="handleCurrentChange"
  />
</template>
