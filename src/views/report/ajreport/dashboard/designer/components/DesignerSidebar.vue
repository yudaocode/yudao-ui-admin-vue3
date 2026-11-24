<!--
  大屏设计器的左侧栏：「工具栏」页签按分组列出可拖入的组件，「图层」页签列出画布上的组件并可拖动排序。
  静态布局（容器、组件条目、图标框）写在模板的 UnoCSS 类上；两个 el-tabs 的样式（组件根与内部节点覆盖）
  由 components/styles/designer.scss 的 .layout-left、.chart-type .type-left 规则提供，这两个类名要保留。
  显示与否（v-if）和折叠按钮留在 index.vue。拖入、点选、排序都只往外发事件，由 index.vue 处理。
-->
<template>
  <div
    class="box-border inline-block h-full overflow-x-hidden overflow-y-auto border-0 bg-[#263445]"
    :style="{ width: width + 'px' }"
  >
    <el-tabs class="layout-left" type="border-card" :stretch="true">
      <!-- 左侧组件栏-->
      <el-tab-pane label="工具栏">
        <template #label> <Icon icon="ep:calendar" class="icon" />工具栏 </template>
        <div class="chart-type flex flex-row overflow-hidden">
          <el-tabs class="type-left" tab-position="left">
            <el-tab-pane v-for="(item, index) in widgetTools" :key="index" :label="item.name">
              <li
                v-for="(it, idx) in item.list"
                :key="idx"
                draggable="true"
                @dragstart="$emit('drag-start', it.code)"
                @dragend="$emit('drag-end')"
              >
                <div
                  class="relative mb-1px h-48px w-full flex cursor-pointer items-center px-6px text-12px"
                >
                  <span
                    class="mr-10px block h-30px w-53px border border-[#3a4659] border-solid bg-[#282a30] text-center leading-30px text-[#409eff]"
                  >
                    <i class="iconfont" :class="it.icon"></i>
                  </span>
                  <span class="!text-12px">{{ it.label }}</span>
                </div>
              </li>
            </el-tab-pane>
          </el-tabs>
        </div>
      </el-tab-pane>
      <!-- 左侧图层-->
      <el-tab-pane label="图层">
        <!-- 不能叫 draggable：宿主的组件自动导入会把 <draggable> 解析成 src/components/Draggable，盖过这里局部注册的 vuedraggable -->
        <aj-layer-draggable
          :model-value="layerWidget"
          item-key="key"
          :animation="300"
          @update:model-value="$emit('update:layerWidget', $event)"
          @update="$emit('layer-sort', $event)"
        >
          <template #item="{ element: item, index }">
            <div
              class="relative mb-1px h-48px w-full flex cursor-pointer items-center px-6px text-12px"
              :class="widgetIndex == index ? 'is-active' : ''"
              @click="$emit('layer-click', $event, index)"
            >
              <span
                class="mr-10px block h-30px w-53px border border-[#3a4659] border-solid bg-[#282a30] text-center leading-30px text-[#409eff]"
              >
                <i class="iconfont" :class="item.icon"></i>
              </span>
              <span class="!text-12px">{{ item.label }}</span>
            </div>
          </template>
        </aj-layer-draggable>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script lang="ts" setup>
// 不能叫 Draggable：宿主的组件自动导入会把 <draggable> 解析成 src/components/Draggable
import AjLayerDraggable from 'vuedraggable'

defineOptions({ name: 'AjDesignerSidebar' })

defineProps({
  // 左侧栏宽度（px）
  width: {
    type: Number,
    required: true
  },
  // 工具栏分组：[{ name, list: [{ code, label, icon }] }]，来自 tools/index.ts
  widgetTools: {
    type: Array as PropType<any[]>,
    required: true
  },
  // 图层列表：[{ key, icon, code, widgetId, label }]，由 index.vue 按画布组件生成（v-model:layer-widget）
  layerWidget: {
    type: Array as PropType<any[]>,
    required: true
  },
  // 当前选中组件的下标，用来高亮图层
  widgetIndex: {
    type: Number,
    required: true
  }
})
defineEmits(['drag-start', 'drag-end', 'update:layerWidget', 'layer-sort', 'layer-click'])
</script>
