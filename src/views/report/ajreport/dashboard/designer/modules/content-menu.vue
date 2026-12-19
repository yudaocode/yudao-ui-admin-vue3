<!--
 * @Descripttion: 组件右键菜单
 * @Author: qianlishi
 * @Date: 2021-6-25 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2023-3-6 17:38:44
-->
<script lang="ts" setup>
import type { LayerAlign } from '../composables/use-layer'

defineOptions({ name: 'ContentMenu' })

const props = defineProps<{
  styleObj?: Record<string, any>
  visible?: boolean
}>()
const emit = defineEmits<{
  'update:visible': [visible: boolean]
  deleteLayer: []
  lockLayer: []
  unlockLayer: []
  copyLayer: []
  moveLayerToTop: []
  moveLayerToBottom: []
  moveLayerUp: []
  moveLayerDown: []
  alignment: [align: LayerAlign]
  groupLayer: []
  ungroupLayer: []
}>()

const message = useMessage()

/** 菜单打开期间，点击页面任意处关闭 */
function closeMenu() {
  emit('update:visible', false)
}

watch(
  () => props.visible,
  (value) => {
    if (value) {
      document.body.addEventListener('click', closeMenu)
    } else {
      document.body.removeEventListener('click', closeMenu)
    }
  }
)

/** 删除图层：确认后再通知设计器 */
async function handleDeleteLayer() {
  try {
    await message.confirm('是否删除所选图层?', '提示')
  } catch {
    message.info('已取消删除')
    return
  }
  emit('deleteLayer')
  message.success('删除成功!')
}

/** 菜单项；name 为 singleSelect 的只在单选时显示，mulSelect 的只在多选时显示，grouped 的只在涉及编组时显示 */
const menuItems: {
  label: string
  icon: string
  name?: 'singleSelect' | 'mulSelect' | 'grouped'
  onClick: () => void
}[] = [
  { label: '删除图层', icon: 'iconguanbi', onClick: handleDeleteLayer },
  { label: '锁定图层', icon: 'iconfuzhi1', name: 'singleSelect', onClick: () => emit('lockLayer') },
  {
    label: '解除锁定',
    icon: 'iconfuzhi1',
    name: 'singleSelect',
    onClick: () => emit('unlockLayer')
  },
  { label: '复制图层', icon: 'iconfuzhi1', onClick: () => emit('copyLayer') },
  { label: '编组', icon: 'iconfuzhi1', name: 'mulSelect', onClick: () => emit('groupLayer') },
  { label: '解除编组', icon: 'iconfuzhi1', name: 'grouped', onClick: () => emit('ungroupLayer') },
  {
    label: '置顶图层',
    icon: 'iconjinlingyingcaiwangtubiao01',
    name: 'singleSelect',
    onClick: () => emit('moveLayerToTop')
  },
  {
    label: '置底图层',
    icon: 'iconleft-copy',
    name: 'singleSelect',
    onClick: () => emit('moveLayerToBottom')
  },
  {
    label: '上移一层',
    icon: 'iconjinlingyingcaiwangtubiao01',
    name: 'singleSelect',
    onClick: () => emit('moveLayerUp')
  },
  {
    label: '下移一层',
    icon: 'iconleft-copy',
    name: 'singleSelect',
    onClick: () => emit('moveLayerDown')
  },
  {
    label: '左对齐',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'left')
  },
  {
    label: '右对齐',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'right')
  },
  {
    label: '左右居中对齐',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'horizontal_center')
  },
  {
    label: '上对齐',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'top')
  },
  {
    label: '下对齐',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'bottom')
  },
  {
    label: '上下居中对齐',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'vertical_center')
  }
]

/** 卸载 */
onBeforeUnmount(() => {
  document.body.removeEventListener('click', closeMenu)
})
</script>

<template>
  <div
    v-show="visible"
    class="fixed z-99999 w-160px list-none bg-[#27343e] p-0 text-[#bcc9d4] shadow-[0_2px_6px_rgb(0_0_0/10%)]"
    :style="styleObj"
  >
    <!-- name 供 useLayer 按单选、多选、是否有编组显示或隐藏对应的菜单项 -->
    <div
      v-for="item in menuItems"
      :key="item.label"
      class="relative z-10000 cursor-pointer list-none px-12px py-8px text-12px"
      :name="item.name"
      @click="item.onClick"
    >
      <!-- !text-12px：压过 iconfont.scss 里 .iconfont 的 16px -->
      <i class="iconfont !text-12px" :class="item.icon"></i> {{ item.label }}
    </div>
  </div>
</template>
