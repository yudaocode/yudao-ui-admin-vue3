<script lang="ts" setup>
import type { AppLink } from './data'
import type { ButtonInstance, ScrollbarInstance } from 'element-plus'
import { split } from 'lodash-es'

import { ProductCategorySelect } from '@/views/mall/product/category/components'
import { getQueryParam, parseId } from '@/utils'

import { APP_LINK_GROUP_LIST, APP_LINK_TYPE_ENUM } from './data'

// APP 链接选择弹框
defineOptions({ name: 'AppLinkSelectDialog' })

const emit = defineEmits<{
  change: [link: string]
  appLinkChange: [appLink: AppLink]
}>()

const activeGroup = ref(APP_LINK_GROUP_LIST[0].name) // 选中的分组，默认选中第一个
const activeAppLink = ref({} as AppLink)

const dialogVisible = ref(false)
/** 打开弹窗：新建的热区还没有链接，按空链接处理 */
function open(link = '') {
  // 进入页面时先重置 activeAppLink，保留当前链接：自定义链接不在列表里，直接确定时不能被清空
  activeAppLink.value = { name: '', path: link }
  dialogVisible.value = true

  // 滚动到当前的链接
  const group = APP_LINK_GROUP_LIST.find((group) =>
    group.links.some((linkItem) => {
      const sameLink = isSameLink(linkItem.path, link)
      if (sameLink) {
        activeAppLink.value = { ...linkItem, path: link }
      }
      return sameLink
    })
  )
  if (group) {
    // 使用 nextTick 的原因：可能 Dom 还没生成，导致滚动失败
    nextTick(() => handleGroupSelected(group.name))
  }
}

/** 处理 APP 链接选中 */
function handleAppLinkSelected(appLink: AppLink) {
  // 只有不同链接时才更新（避免重复触发）
  if (!isSameLink(appLink.path, activeAppLink.value.path)) {
    // 如果新链接的 path 为空，则沿用当前 activeAppLink 的 path
    const path = appLink.path || activeAppLink.value.path
    activeAppLink.value = { ...appLink, path: path }
  }
  switch (appLink.type) {
    case APP_LINK_TYPE_ENUM.PRODUCT_CATEGORY_LIST:
      detailSelectDialog.value.visible = true
      detailSelectDialog.value.type = appLink.type
      // 返显
      detailSelectDialog.value.id =
        parseId(getQueryParam('id', 'http://127.0.0.1' + activeAppLink.value.path)) || undefined
      break
    default:
      break
  }
}

/** 处理绑定值更新 */
function handleSubmit() {
  dialogVisible.value = false
  emit('change', activeAppLink.value.path)
  emit('appLinkChange', activeAppLink.value)
}

const groupTitleRefs = ref<HTMLInputElement[]>([])
/**
 * 处理右侧链接列表滚动
 * @param scrollTop 滚动条的位置
 */
function handleScroll({ scrollTop }: { scrollTop: number }) {
  const titleEl = groupTitleRefs.value.find((titleEl: HTMLInputElement) => {
    // 获取标题的位置信息
    const { offsetHeight, offsetTop } = titleEl
    // 判断标题是否在可视范围内
    return scrollTop >= offsetTop && scrollTop < offsetTop + offsetHeight
  })
  // 只需处理一次
  if (titleEl && activeGroup.value !== titleEl.textContent) {
    activeGroup.value = titleEl.textContent || ''
    // 同步左侧的滚动条位置
    scrollToGroupBtn(activeGroup.value)
  }
}

const linkScrollbar = ref<ScrollbarInstance>() // 右侧滚动条
/** 处理分组选中 */
function handleGroupSelected(group: string) {
  activeGroup.value = group
  const titleRef = groupTitleRefs.value.find((item: HTMLInputElement) => item.textContent === group)
  if (titleRef) {
    // 滚动分组标题
    linkScrollbar.value?.setScrollTop(titleRef.offsetTop)
  }
}

const groupScrollbar = ref<ScrollbarInstance>()
const groupBtnRefs = ref<ButtonInstance[]>([])
/** 自动滚动分组按钮，确保分组按钮保持在可视区域内 */
function scrollToGroupBtn(group: string) {
  const groupBtn = groupBtnRefs.value
    .map((btn: ButtonInstance) => btn['ref'])
    .find((ref: HTMLButtonElement) => ref.textContent === group)
  if (groupBtn) {
    groupScrollbar.value?.setScrollTop(groupBtn.offsetTop)
  }
}

/** 是否为相同的链接（不比较参数，只比较链接） */
function isSameLink(link1: string, link2: string) {
  return split(link1, '?', 1)[0] === split(link2, '?', 1)[0]
}

const detailSelectDialog = ref<{
  visible: boolean
  id?: number
  type?: APP_LINK_TYPE_ENUM
}>({
  visible: false,
  id: undefined,
  type: undefined
})
/** 处理详情选择 */
function handleProductCategorySelected(id: number) {
  const url = new URL(activeAppLink.value.path, 'http://127.0.0.1')
  // 修改 id 参数
  url.searchParams.set('id', `${id}`)
  // 排除域名
  activeAppLink.value.path = `${url.pathname}${url.search}`
  // 关闭对话框
  detailSelectDialog.value.visible = false
  // 重置 id
  detailSelectDialog.value.id = undefined
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="选择链接" width="65%">
    <div class="h-500px flex gap-8px">
      <!-- 左侧分组列表 -->
      <ElScrollbar wrap-class="h-full" ref="groupScrollbar" view-class="flex flex-col">
        <ElButton
          v-for="(group, groupIndex) in APP_LINK_GROUP_LIST"
          :key="groupIndex"
          :class="[
            'm-r-16px m-l-0px! justify-start! w-90px',
            { active: activeGroup === group.name }
          ]"
          ref="groupBtnRefs"
          :text="activeGroup !== group.name"
          :type="activeGroup === group.name ? 'primary' : 'default'"
          @click="handleGroupSelected(group.name)"
        >
          {{ group.name }}
        </ElButton>
      </ElScrollbar>
      <!-- 右侧链接列表 -->
      <ElScrollbar class="h-full flex-1" @scroll="handleScroll" ref="linkScrollbar">
        <div v-for="(group, groupIndex) in APP_LINK_GROUP_LIST" :key="groupIndex">
          <!-- 分组标题 -->
          <div class="font-bold" ref="groupTitleRefs">{{ group.name }}</div>
          <!-- 链接列表 -->
          <ElTooltip
            v-for="(appLink, appLinkIndex) in group.links"
            :key="appLinkIndex"
            :content="appLink.path"
            placement="bottom"
            :show-after="300"
          >
            <ElButton
              class="m-b-8px m-r-8px m-l-0px!"
              :type="isSameLink(appLink.path, activeAppLink.path) ? 'primary' : 'default'"
              @click="handleAppLinkSelected(appLink)"
            >
              {{ appLink.name }}
            </ElButton>
          </ElTooltip>
        </div>
      </ElScrollbar>
    </div>
    <!-- 底部对话框操作按钮 -->
    <template #footer>
      <ElButton type="primary" @click="handleSubmit">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
  <Dialog v-model="detailSelectDialog.visible" title="" width="50%">
    <ElForm class="min-h-200px">
      <ElFormItem
        label="选择分类"
        v-if="detailSelectDialog.type === APP_LINK_TYPE_ENUM.PRODUCT_CATEGORY_LIST"
      >
        <ProductCategorySelect
          v-model="detailSelectDialog.id"
          :parent-id="0"
          @update:model-value="handleProductCategorySelected"
        />
      </ElFormItem>
    </ElForm>
  </Dialog>
</template>
