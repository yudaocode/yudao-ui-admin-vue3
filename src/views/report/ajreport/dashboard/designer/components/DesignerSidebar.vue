<!--
  大屏设计器的左侧栏：「工具栏」页签按分组列出可拖入的组件，「图层」页签列出画布上的组件并可拖动排序。
  从设计器入口 index.vue 的模板原样拆出（W3），DOM 结构和 class 不变，样式仍由 styles/screen.scss 的 .layout-left 规则提供。
  显示与否（v-if）和折叠按钮留在 index.vue。拖入、点选、排序都只往外发事件，由 index.vue 调用原来的方法。
-->
<template>
  <div class="layout-left" :style="{ width: width + 'px' }">
    <el-tabs class="layout-left" type="border-card" :stretch="true">
      <!-- 左侧组件栏-->
      <el-tab-pane label="工具栏">
        <template #label>
          <Icon icon="ep:calendar" class="icon" />工具栏
        </template>
        <div class="chart-type">
          <el-tabs class="type-left" tab-position="left">
            <el-tab-pane
              v-for="(item, index) in widgetTools"
              :key="index"
              :label="item.name"
            >
              <li
                v-for="(it, idx) in item.list"
                :key="idx"
                draggable="true"
                @dragstart="$emit('drag-start', it.code)"
                @dragend="$emit('drag-end')"
              >
                <div class="tools-item">
                  <span class="tools-item-icon">
                    <i class="iconfont" :class="it.icon"></i>
                  </span>
                  <span class="tools-item-text">{{ it.label }}</span>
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
              class="tools-item"
              :class="widgetIndex == index ? 'is-active' : ''"
              @click="$emit('layer-click', $event, index)"
            >
              <span class="tools-item-icon">
                <i class="iconfont" :class="item.icon"></i>
              </span>
              <span class="tools-item-text">{{ item.label }}</span>
            </div>
          </template>
        </aj-layer-draggable>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
import draggable from "vuedraggable";

export default {
  name: "AjDesignerSidebar",
  components: {
    AjLayerDraggable: draggable,
  },
  props: {
    // 左侧栏宽度（px）
    width: {
      type: Number,
      required: true,
    },
    // 工具栏分组：[{ name, list: [{ code, label, icon }] }]，来自 tools/index.js
    widgetTools: {
      type: Array,
      required: true,
    },
    // 图层列表：[{ key, icon, code, widgetId, label }]，由 index.vue 按画布组件生成（v-model:layer-widget）
    layerWidget: {
      type: Array,
      required: true,
    },
    // 当前选中组件的下标，用来高亮图层
    widgetIndex: {
      type: Number,
      required: true,
    },
  },
  emits: ["drag-start", "drag-end", "update:layerWidget", "layer-sort", "layer-click"],
};
</script>
