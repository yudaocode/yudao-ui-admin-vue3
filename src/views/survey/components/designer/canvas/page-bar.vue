<!-- 画布上方的分页导航：切换展示的页，以及新增、复制、移动与删除整页 -->
<script lang="ts" setup>
import { useDesigner } from '../composables/use-designer'
import { isPageMovable } from '../utils'

defineOptions({ name: 'SurveyDesignerPageBar' })

const TAB_CLASS =
  'h-26px flex-none cursor-pointer border-0 rounded-4px px-10px text-13px tabular-nums whitespace-nowrap' // 页签的公共样式

const { activePage, addPage, copyPage, currentPage, movePage, pages, removePage, selectPage } =
  useDesigner()

const tabsRef = shallowRef<HTMLElement>()

/** 获取页签的颜色 */
function getTabClass(pageIndex: number | null) {
  return pageIndex === activePage.value
    ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
    : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
}

/** 页数较多时，保持当前页签可见 */
watch(
  activePage,
  () => {
    const element = tabsRef.value?.querySelector('[aria-pressed="true"]')
    element?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  },
  { flush: 'post' }
)
</script>

<template>
  <div
    class="h-40px flex flex-none items-center gap-8px border-b border-[var(--el-border-color-lighter)] bg-[var(--el-bg-color)] px-12px"
  >
    <!-- 页签 -->
    <ElScrollbar class="min-w-0">
      <div
        ref="tabsRef"
        class="h-40px w-max flex items-center gap-4px"
        role="group"
        aria-label="画布展示的页"
      >
        <button
          type="button"
          :class="[TAB_CLASS, getTabClass(null)]"
          :aria-pressed="activePage === null"
          @click="selectPage(null)"
        >
          全部
        </button>
        <button
          v-for="page in pages"
          :key="page.index"
          type="button"
          :class="[TAB_CLASS, getTabClass(page.index)]"
          :aria-pressed="activePage === page.index"
          :title="`只看第 ${page.index + 1} 页，共 ${page.questionCount} 题`"
          @click="selectPage(page.index)"
        >
          第 {{ page.index + 1 }} 页 ({{ page.questionCount }})
        </button>
      </div>
    </ElScrollbar>
    <ElButton link type="primary" class="flex-none" @click="addPage">
      <Icon icon="ep:plus" class="mr-2px" />新增分页
    </ElButton>
    <!-- 当前页操作 -->
    <div v-if="currentPage" class="ml-auto flex flex-none items-center">
      <ElButton
        link
        :disabled="currentPage.questions.length === 0"
        @click="copyPage(currentPage.index)"
      >
        复制本页
      </ElButton>
      <ElButton
        link
        title="与上一页互换，空白页不能换序"
        :disabled="!isPageMovable(pages, currentPage.index, -1)"
        @click="movePage(currentPage.index, -1)"
      >
        前移
      </ElButton>
      <ElButton
        link
        title="与下一页互换，空白页不能换序"
        :disabled="!isPageMovable(pages, currentPage.index, 1)"
        @click="movePage(currentPage.index, 1)"
      >
        后移
      </ElButton>
      <ElButton
        link
        type="danger"
        :disabled="pages.length < 2"
        @click="removePage(currentPage.index)"
      >
        删除本页
      </ElButton>
    </div>
  </div>
</template>
