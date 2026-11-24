<!--
 * @Descripttion: 组件右键菜单
 * @Author: qianlishi
 * @Date: 2021-6-25 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2023-3-6 17:38:44
-->
<template>
  <div v-show="visible" class="contentmenu" :style="styleObj">
    <div class="contentmenu__item" @click="handleDeleteLayer">
      <i class="iconfont iconguanbi"></i> 删除图层
    </div>
    <div class="contentmenu__item" @click="emit('lockLayer')" name="singleSelect">
      <i class="iconfont iconfuzhi1"></i> 锁定图层
    </div>
    <div class="contentmenu__item" @click="emit('unlockLayer')" name="singleSelect">
      <i class="iconfont iconfuzhi1"></i> 解除锁定
    </div>
    <div class="contentmenu__item" @click="emit('copyLayer')">
      <i class="iconfont iconfuzhi1"></i> 复制图层
    </div>
    <div class="contentmenu__item" @click="emit('moveLayerToTop')" name="singleSelect">
      <i class="iconfont iconjinlingyingcaiwangtubiao01"></i> 置顶图层
    </div>
    <div class="contentmenu__item" @click="emit('moveLayerToBottom')" name="singleSelect">
      <i class="iconfont iconleft-copy"></i> 置底图层
    </div>
    <div class="contentmenu__item" @click="emit('moveLayerUp')" name="singleSelect">
      <i class="iconfont iconjinlingyingcaiwangtubiao01"></i> 上移一层
    </div>
    <div class="contentmenu__item" @click="emit('moveLayerDown')" name="singleSelect">
      <i class="iconfont iconleft-copy"></i> 下移一层
    </div>
    <div class="contentmenu__item" @click="emit('alignment', 'left')" name="mulSelect">
      <i class="iconfont iconzhankai"></i> 左对齐
    </div>
    <div class="contentmenu__item" @click="emit('alignment', 'right')" name="mulSelect">
      <i class="iconfont iconzhankai"></i> 右对齐
    </div>
    <div class="contentmenu__item" @click="emit('alignment', 'horizontal_center')" name="mulSelect">
      <i class="iconfont iconzhankai"></i> 左右居中对齐
    </div>
    <div class="contentmenu__item" @click="emit('alignment', 'top')" name="mulSelect">
      <i class="iconfont iconzhankai"></i> 上对齐
    </div>
    <div class="contentmenu__item" @click="emit('alignment', 'bottom')" name="mulSelect">
      <i class="iconfont iconzhankai"></i> 下对齐
    </div>
    <div class="contentmenu__item" @click="emit('alignment', 'vertical_center')" name="mulSelect">
      <i class="iconfont iconzhankai"></i> 上下居中对齐
    </div>
  </div>
</template>
<script lang="ts" setup>
// TODO @AI：unocss？
import type { LayerAlign } from '../composables/useLayer'

defineOptions({ name: 'ContentMenu' })

const props = defineProps({
  styleObj: Object,
  visible: Boolean
})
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
}>()

const message = useMessage()

/** 菜单打开期间，点击页面任意处关闭 */
const closeMenu = () => {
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

onBeforeUnmount(() => {
  document.body.removeEventListener('click', closeMenu)
})

/** 删除图层：确认后再通知设计器 */
const handleDeleteLayer = async () => {
  try {
    await message.confirm('是否删除所选图层?', '提示')
  } catch {
    message.info('已取消删除')
    return
  }
  emit('deleteLayer')
  message.success('删除成功!')
}
</script>
<style lang="scss">
.aj-dashboard-designer {
  .contentmenu {
    position: fixed;
    z-index: 99999;
    width: 160px;
    padding: 0;
    color: #bcc9d4;
    list-style: none;
    background: #27343e;
    box-shadow: 0 2px 6px rgb(0 0 0 / 10%);

    .contentmenu__item {
      position: relative;
      z-index: 10000;
      padding: 8px 12px;
      font-size: 12px;
      list-style: none;
      cursor: pointer;
    }

    .iconfont {
      font-size: 12px;
    }
  }
}
</style>
