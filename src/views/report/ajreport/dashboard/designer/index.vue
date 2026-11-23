<!--
 * @Descripttion: 大屏报表设计器-主体页面
 * @Author: Devli
 * @Date: 2021-3-19 10:23:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2023-03-17 17:38:44
-->
<template>
  <div class="layout aj-dashboard-designer">
    <el-result
      v-if="!hasDesignPermission"
      class="no-permission"
      icon="warning"
      title="无权限"
      sub-title="当前账号没有大屏设计权限（report:aj-dashboard:design）"
    />
    <template v-else>
    <designer-sidebar
      v-if="toolIsShow"
      v-model:layer-widget="layerWidget"
      :width="widthLeftForTools"
      :widget-tools="widgetTools"
      :widget-index="widgetIndex"
      @drag-start="dragStart"
      @drag-end="dragEnd"
      @layer-sort="datadragEnd"
      @layer-click="layerClick"
    />

    <div
      class="layout-left-fold"
      :style="{ width: widthLeftForToolsHideButton + 'px' }"
      @click="toolIsShow = !toolIsShow"
    >
      <Icon icon="ep:arrow-right" :size="18" />
    </div>

    <div
      class="layout-middle"
      :style="{ width: middleWidth + 'px', height: middleHeight + 'px' }"
    >
      <designer-toolbar
        ref="toolbar"
        :current-size-range-index="currentSizeRangeIndex"
        :default-size-index="defaultSize.index"
        :scale-num="scaleNum"
        :import-request="handleUpload"
        @save="saveData"
        @preview="viewScreen"
        @undo="handleUndo"
        @redo="handleRedo"
        @set-size="setSize"
        @export="exportDashboard"
      />
      <!-- 中间操作内容  主体 -->
      <div class="workbench-container" @mousedown="handleMouseDown">
        <div
          :style="{
            width: (+bigscreenWidth + 18) * bigscreenScaleInWorkbench + 'px',
            height: (+bigscreenHeight + 18) * bigscreenScaleInWorkbench + 'px',
          }"
          class="vue-ruler-tool-wrap"
        >
          <!-- 大屏设计页面的标尺插件 -->
          <ruler-tool
            ref="vue-ruler-tool"
            v-model="dashboard.presetLine"
            class="vueRuler"
            :step-length="50"
            :parent="true"
            :position="'relative'"
            :is-scale-revise="true"
            v-model:visible="dashboard.presetLineVisible"
            :style="{
              width: +bigscreenWidth + 18 + 'px',
              height: +bigscreenHeight + 18 + 'px',
              transform:
                currentSizeRangeIndex === defaultSize.index
                  ? workbenchTransform
                  : `scale(${sizeRange[currentSizeRangeIndex] / 100})`,
              transformOrigin: '0 0',
            }"
          >
            <div
              id="workbench"
              class="workbench"
              :style="{
                width: bigscreenWidth + 'px',
                height: bigscreenHeight + 'px',
                'background-color': dashboard.backgroundColor,
                'background-image': 'url(' + dashboard.backgroundImageUrl + ')',
                'background-position': '0% 0%',
                'background-size': '100% 100%',
                'background-repeat': 'initial',
                'background-attachment': 'initial',
                'background-origin': 'initial',
                'background-clip': 'initial',
              }"
              @click.self="setOptionsOnClickScreen"
              @drop="widgetOnDragged($event)"
              @dragover="dragOver($event)"
              @mousedown.self="downEvent($event)"
              @mouseup="upEvent($event)"
              @mousemove="moveEvent($event)"
            >
              <div v-if="grade" class="bg-grid"></div>
              <widget
                ref="widgets"
                v-for="(widget, index) in widgets"
                :key="index"
                v-model:value="widget.value"
                :index="index"
                :step="step"
                :type="widget.type"
                :bigscreen="{ bigscreenWidth, bigscreenHeight }"
                @onActivated="setOptionsOnClickWidget"
                @contextmenu.prevent="rightClick($event, index)"
                @mousedown.prevent="widgetsClick($event, index)"
                @mouseup.prevent="grade = false"
              />
            </div>
          </ruler-tool>
        </div>
      </div>
    </div>

    <div class="layout-right" :style="{ width: widthLeftForOptions + 'px' }">
      <el-tabs v-model="activeName" type="border-card" :stretch="true">
        <el-tab-pane
          v-if="
            !isEmpty(widgetOptions.setup) || !isEmpty(widgetOptions.collapse)
          "
          name="first"
          label="配置"
        >
          <dynamicForm
            ref="formData"
            :options="widgetOptions.setup"
            :layer-widget="layerWidget"
            :widget-index="widgetIndex"
            :widget-params-config="widgetParamsConfig"
            @onChanged="(val) => widgetValueChanged('setup', val)"
          />
        </el-tab-pane>
        <el-tab-pane
          v-if="!isEmpty(widgetOptions.data)"
          name="second"
          label="数据"
        >
          <dynamicForm
            ref="formData"
            :options="widgetOptions.data"
            @onChanged="(val) => widgetValueChanged('data', val)"
          />
        </el-tab-pane>
        <el-tab-pane
          v-if="!isEmpty(widgetOptions.position)"
          name="third"
          label="坐标"
        >
          <dynamicForm
            ref="formData"
            :options="widgetOptions.position"
            @onChanged="(val) => widgetValueChanged('position', val)"
          />
        </el-tab-pane>
      </el-tabs>
    </div>

    <content-menu
      v-model:visible="visibleContentMenu"
      :style-obj="styleObj"
      @deletelayer="deletelayer"
      @lockLayer="lockLayer"
      @noLockLayer="noLockLayer"
      @copylayer="copylayer"
      @istopLayer="istopLayer"
      @setlowLayer="setlowLayer"
      @moveupLayer="moveupLayer"
      @movedownLayer="movedownLayer"
      @alignment="alignment($event)"
    />
    </template>
  </div>
</template>

<script>
import {widgetTools, getToolByCode} from "./tools/index";
import persistMixin from "./mixins/persist";
import layerMixin from "./mixins/layer";
import selectionMixin from "./mixins/selection";
import { designerStore } from "@/views/report/ajreport/dashboard/designer/support/store";
import widget from "./widget/widget.vue";
import dynamicForm from "./components/dynamicForm.vue";
import RulerTool from "@/views/report/ajreport/dashboard/designer/support/RulerTool.vue"; // 大屏设计页面的标尺
import contentMenu from "./components/contentMenu.vue";
import DesignerToolbar from "./components/DesignerToolbar.vue";
import DesignerSidebar from "./components/DesignerSidebar.vue";
import { checkPermi } from "@/utils/permission";
import { isEmpty, isObject } from "@/utils/is";
import { cloneDeep } from "lodash-es";
import "./styles/iconfont.scss";
import "./styles/screen.scss";

export default {
  name: "AjDashboardDesigner",
  components: {
    DesignerToolbar,
    DesignerSidebar,
    RulerTool,
    widget,
    dynamicForm,
    contentMenu,
  },
  // 原来混入 screenMixins.js 和 widgetMixin.js。screenMixins.js 拆成 persist.js（取数、保存、导入导出）和 layer.js（图层、右键、撤销重做），
  // 缩放和标尺回到本文件；widgetMixin.js 里设计器用的 bodyWidth、bodyHeight、getDomTopLeftById 也挪到本文件，设计器不再混入它。
  // layer.js 在前：created 里先建撤销记录、再取数，和原来的顺序一致
  mixins: [layerMixin, persistMixin, selectionMixin],
  data() {
    return {
      // 进入设计器需要 report:aj-dashboard:design 权限，没有权限显示提示，不取数
      hasDesignPermission: checkPermi(["report:aj-dashboard:design"]),
      timers: [], // 延时任务的定时器，卸载时清理
      mouseupHandler: null, // window 的 mouseup 监听，卸载时移除
      grade: false,
      layerWidget: [],
      widgetTools: widgetTools, // 左侧工具栏的组件图标，将js变量加入到当前作用域
      widthLeftForTools: 200, // 左侧工具栏宽度
      widthLeftForToolsHideButton: 15, // 左侧工具栏折叠按钮宽度
      widthLeftForOptions: 300, // 右侧属性配置区
      widthPaddingTools: 18,
      toolIsShow: true, // 左侧工具栏是否显示

      bigscreenWidth: 1920, // 大屏设计的大小
      bigscreenHeight: 1080,

      dashboard: {},

      // 大屏的标记
      screenCode: "",
      dragWidgetCode: "", //从工具栏拖拽的组件code
      // 大屏画布中的组件
      widgets: [], // 工作区中拖放的组件
      // 当前激活组件
      widgetIndex: 0,
      // 当前激活组件右侧配置属性
      widgetOptions: {
        setup: [], // 配置
        data: [], // 数据
        position: [], // 坐标
      },
      flagWidgetClickStopPropagation: false, // 点击组件时阻止事件冒泡传递到画布click事件上

      activeName: "first",
      scaleNum: 0, // 当前缩放百分比的值
      sizeRange: [20, 40, 60, 80, 100, 150, 200, 300, 400], // 缩放百分比
      currentSizeRangeIndex: -1, // 当前是哪个缩放比分比,
      currentWidgetTotal: 0,
      widgetParamsConfig: [], // 各组件动态数据集的参数配置情况
    };
  },
  computed: {
    // 网页宽度
    bodyWidth() {
      return document.body.clientWidth
    },
    // 网页高度
    bodyHeight() {
      return document.body.clientHeight
    },
    // 左侧折叠切换时，动态计算中间区的宽度
    middleWidth() {
      let widthLeftAndRight = 0;
      if (this.toolIsShow) {
        widthLeftAndRight += this.widthLeftForTools; // 左侧工具栏宽度
      }
      widthLeftAndRight += this.widthLeftForToolsHideButton; // 左侧工具栏折叠按钮宽度
      widthLeftAndRight += this.widthLeftForOptions; // 右侧配置栏宽度

      let middleWidth = this.bodyWidth - widthLeftAndRight;
      return middleWidth;
    },
    middleHeight() {
      return this.bodyHeight;
    },
    // 设计台按大屏的缩放比例
    bigscreenScaleInWorkbench() {
      let widthScale =
        (this.middleWidth - this.widthPaddingTools) / this.bigscreenWidth;
      let heightScale =
        (this.middleHeight - this.widthPaddingTools) / this.bigscreenHeight;
      return Math.min(widthScale, heightScale);
    },
    workbenchTransform() {
      return `scale(${this.bigscreenScaleInWorkbench}, ${this.bigscreenScaleInWorkbench})`;
    },
    // 大屏在设计模式的大小
    bigscreenWidthInWorkbench() {
      return this.getPXUnderScale(this.bigscreenWidth) + this.widthPaddingTools;
    },
    bigscreenHeightInWorkbench() {
      return (
        this.getPXUnderScale(this.bigscreenHeight) + this.widthPaddingTools
      );
    },
    step() {
      return Number(100 / (this.bigscreenScaleInWorkbench * 100));
    },
    // 初始的缩放百分比 和 下标
    defaultSize() {
      const obj = {
        index: -1,
        size: "50",
      };
      this.sizeRange.some((item, index) => {
        if (item <= 100 * this.bigscreenScaleInWorkbench) {
          obj.index = index;
          obj.size = 100 * this.bigscreenScaleInWorkbench;
        }
      });
      if (obj.index === -1) {
        obj.index = 0;
        obj.size = this.sizeRange[0];
      }
      return obj;
    },
  },
  watch: {
    defaultSize: {
      handler(val) {
        if (val !== -1) {
          this.currentSizeRangeIndex = val.index;
          this.scaleNum = val.size;
        }
      },
      immediate: true,
    },
    bigscreenWidth() {
      this.initVueRulerTool();
    },
    bigscreenHeight() {
      this.initVueRulerTool();
    },
    widgets: {
      handler(val) {
        this.getLayerData(val);
        this.handlerdynamicDataParamsConfig(val);
        //以下部分是记录历史
        this.$nextTick(() => {
          this.revoke.push(this.widgets);
        });
      },
      deep: true,
    },
  },
  mounted() {
    if (!this.hasDesignPermission) return;
    this.widgets = [];
    this.mouseupHandler = () => {
      this.grade = false;
    };
    window.addEventListener("mouseup", this.mouseupHandler);
    this.$nextTick(() => {
      this.initVueRulerTool(); // 初始化 修正插件样式
    });
  },
  beforeUnmount() {
    if (this.mouseupHandler) {
      window.removeEventListener("mouseup", this.mouseupHandler);
      this.mouseupHandler = null;
    }
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
    if (this.rect && this.rect.parentNode) {
      this.rect.parentNode.removeChild(this.rect);
    }
    this.rect = null;
    designerStore.reset();
  },
  methods: {
    isEmpty, // 模板里判断配置、数据、坐标页签是否显示
    // 延时执行，并记录定时器以便卸载时清理
    delayRun(fn, ms) {
      const id = setTimeout(() => {
        this.timers = this.timers.filter((t) => t !== id);
        fn();
      }, ms);
      this.timers.push(id);
    },
    // 画布上的组件实例列表（没有组件时 Vue 3 的 v-for ref 为 undefined）
    getWidgetRefs() {
      return this.$refs.widgets || [];
    },
    // 获取图层数据
    getLayerData(val) {
      const layerWidgetArr = [];
      for (let i = 0; i < val.length; i++) {
        const obj = { key: "item" + i }; // 图层拖拽列表的 item-key
        const myItem = getToolByCode(val[i].type);
        obj.icon = myItem.icon;
        obj.code = myItem.code; // 组件类型code
        obj.widgetId = val[i].value.widgetId || ""; // 唯一id
        if (val[i].value.paramsKeys) {
          obj.paramsKeys = val[i].value.paramsKeys;
        }
        const options = val[i].options["setup"];
        options.forEach((el) => {
          if (el.name == "layerName") {
            obj.label = el.value;
          }
        });
        layerWidgetArr.push(obj);
      }
      this.layerWidget = layerWidgetArr;
    },
    // 返回每个组件的动态数据集参数配置情况
    handlerdynamicDataParamsConfig(val) {
      this.widgetParamsConfig = val.map((item) => {
        return item.value.data;
      });
    },
    /**
  * @param num: 0缩小 1放大 2默认比例
  * sizeRange: [20, 40, 60, 72, 100, 150, 200, 300, 400]
  */
    setSize(num) {
      switch (num) {
        case 0: this.currentSizeRangeIndex === 0 ? '' : this.currentSizeRangeIndex -= 1;
          break;
        case 1: this.currentSizeRangeIndex === 8 ? '' : this.currentSizeRangeIndex += 1;
          break;
        case 2: this.currentSizeRangeIndex = this.defaultSize.index;
      }
      this.scaleNum = this.currentSizeRangeIndex === this.defaultSize.index ? this.defaultSize.size : this.sizeRange[this.currentSizeRangeIndex];
    },
    // 初始化 修正插件样式
    initVueRulerTool() {
      if (!this.$refs["vue-ruler-tool"]) return;
      const vueRulerToolDom = this.$refs["vue-ruler-tool"].$el; // 操作面板 标尺组件（support/RulerTool.vue）
      const contentDom = vueRulerToolDom.querySelector(".vue-ruler-content");
      const vueRulerX = vueRulerToolDom.querySelector(".vue-ruler-h"); // 横向标尺
      const vueRulerY = vueRulerToolDom.querySelector(".vue-ruler-v"); // 纵向标尺
      contentDom.style.width = "100%";
      contentDom.style.height = "100%";

      let xHtmlContent = "";
      let yHtmlContent = "";
      let currentNum = 0;
      while (currentNum < +this.bigscreenWidth) {
        xHtmlContent += `<span class="n" style="left: ${currentNum + 2}px;">${currentNum}</span>`;
        currentNum += 50;
      }
      currentNum = 0;
      while (currentNum < +this.bigscreenHeight) {
        yHtmlContent += `<span class="n" style="top: ${currentNum + 2}px;">${currentNum}</span>`;
        currentNum += 50;
      }
      vueRulerX.innerHTML = xHtmlContent;
      vueRulerY.innerHTML = yHtmlContent;
    },
    // 获取dom在屏幕中的top和left
    getDomTopLeftById(id) {
      let dom = document.getElementById(id)
      let top = 0
      let left = 0
      if (dom != null) {
        top = dom.getBoundingClientRect().top
        left = dom.getBoundingClientRect().left
      }
      return { top: top, left: left }
    },
    // 屏幕坐标（clientX、clientY）换算成画布坐标：减去画布左上角，再除以当前缩放比例。拖入组件和框选共用
    getWorkbenchPoint(clientX, clientY) {
      let workbenchPosition = this.getDomTopLeftById("workbench");
      let widgetTopInWorkbench = clientY - workbenchPosition.top;
      let widgetLeftInWorkbench = clientX - workbenchPosition.left;

      const targetScale =
        this.currentSizeRangeIndex === this.defaultSize.index
          ? this.bigscreenScaleInWorkbench
          : this.sizeRange[this.currentSizeRangeIndex] / 100;
      const x = widgetLeftInWorkbench / targetScale;
      const y = widgetTopInWorkbench / targetScale;
      return { x, y };
    },
    // 在缩放模式下的大小
    getPXUnderScale(px) {
      return this.bigscreenScaleInWorkbench * px;
    },
    dragStart(widgetCode) {
      this.dragWidgetCode = widgetCode;
      this.currentWidgetTotal = this.widgets.length; // 当前操作面板上有多少各组件
    },
    dragEnd() {
      /**
       * 40@remarks 新增组件到操作面板后，右边的配置有更新，但是当前选中的组件没更新，导致配置错乱的bug;
       * 由于拖动组件拖到非操作面板上是不会添加组件，还需判断是否添加组件到操作面板上;
       */
      this.$nextTick(() => {
        if (this.widgets.length === this.currentWidgetTotal + 1) {
          // 确实新增了一个组件到操作面板上
          console.log(
            `新添加 '${
              this.widgets[this.currentWidgetTotal].value.setup.layerName
            }' 组件到操作面板`
          );
          const uuid = Number(Math.random().toString().substr(2)).toString(36);
          this.widgets[this.currentWidgetTotal].value.widgetId = uuid;
          this.layerWidget[this.currentWidgetTotal].widgetId = uuid;
          this.widgets[this.currentWidgetTotal].value.widgetCode = this.dragWidgetCode;
          const index = this.widgets.length - 1;
          this.widgetIndex = index;
          this.widgetsClickAndCtrl(index); // 选中当前新增的组件
          this.grade = false; // 去除网格线
        }
      });
    },
    dragOver(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      evt.dataTransfer.dropEffect = "copy";
    },
    // 拖动一个组件放到工作区中去，在拖动结束时，放到工作区对应的坐标点上去
    widgetOnDragged(evt) {
      let widgetType = this.dragWidgetCode;

      // 获取结束坐标（屏幕坐标换算成画布坐标）
      const { x, y } = this.getWorkbenchPoint(evt.clientX, evt.clientY);

      // 复制一个组件
      let tool = getToolByCode(widgetType);
      let widgetJson = {
        type: widgetType,
        value: {
          setup: {},
          data: {},
          position: {
            width: 0,
            height: 0,
            left: 0,
            top: 0,
            zIndex: 0,
          },
        },
        options: tool.options,
      };
      // 处理默认值
      const widgetJsonValue = this.getWidgetConfigValue(widgetJson);

      widgetJsonValue.value.position.left =
        x - widgetJsonValue.value.position.width / 2;
      widgetJsonValue.value.position.top =
        y - widgetJsonValue.value.position.height / 2;

      // 将选中的复制组件，放到工作区中去
      this.widgets.push(cloneDeep(widgetJsonValue));
      // 激活新组件的配置属性
      this.setOptionsOnClickWidget(this.widgets.length - 1);
    },
    getWidgetConfigValue(widgetJson) {
      this.setWidgetConfigValue(
        widgetJson.options.setup,
        widgetJson.value.setup
      );
      this.setWidgetConfigValue(
        widgetJson.options.position,
        widgetJson.value.position
      );
      this.setWidgetConfigValue(widgetJson.options.data, widgetJson.value.data);

      return widgetJson;
    },
    setWidgetConfigValue(config, configValue) {
      // 循环遍历前非空判断
      if (config) {
        config.forEach((item) => {
          if (isObject(item)) {
            configValue[item.name] = item.value;
          }
          if (Array.isArray(item)) {
            item.forEach((itemChild) => {
              itemChild.list.forEach((ev) => {
                configValue[ev.name] = ev.value;
              });
            });
          }
        });
      }
    },
    layerClick(event,index) {
      this.widgetIndex = index;
      this.widgetsClick(event,index);
    },
    // 如果是点击大屏设计器中的底层，加载大屏底层属性
    setOptionsOnClickScreen() {
      console.log("setOptionsOnClickScreen");
      if(this.selectedWidgets.length > 0  && this.kuangSelectFlag){
        //如果Ctrl多选过程中，点击了大屏底层，就清空 this.selectedWidgets
        return;
      }
      this.selectFlag = false;
      this.kuangSelectFlag = false;
      this.selectedWidgets = [];
      this.screenCode = "screen";
      // 选中不同的组件 右侧都显示第一栏
      this.activeName = "first";
      this.widgetOptions = getToolByCode("screen")["options"];
    },
    // 如果是点击某个组件，获取该组件的配置项
    setOptionsOnClickWidget(obj) {
      this.screenCode = "";
      if (typeof obj == "number") {
        // 先把当前组件下标切到新组件，再换右侧表单的配置项：
        // Element Plus 的开关等控件在挂载时可能补发 change，下标还是旧的话，新组件的默认值会被写到上一个组件上
        this.widgetIndex = obj;
        this.widgetOptions = cloneDeep(this.widgets[obj]["options"]);
        return;
      }
      if (obj.index < 0 || obj.index >= this.widgets.length) {
        return;
      }
      this.widgetIndex = obj.index;
      this.widgets[obj.index].value.position = obj;
      this.widgets[obj.index].options.position.forEach((el) => {
        for (const key in obj) {
          if (el.name == key) {
            el.value = obj[key];
          }
        }
      });
      this.widgetOptions = cloneDeep(this.widgets[obj.index]["options"]);
    },
    // 将当前选中的组件，右侧属性值更新
    widgetValueChanged(key, val) {
      console.log("key", key);
      console.log("val", val);
      console.log(this.widgetOptions);
      if (this.screenCode == "screen") {
        let newSetup = [];
        this.dashboard = cloneDeep(val);
        console.log("asd", this.dashboard);
        console.log(this.widgetOptions);
        if (this.bigscreenWidth != this.dashboard.width) {
          this.bigscreenWidth = this.dashboard.width;
        }
        if (this.bigscreenHeight != this.dashboard.height) {
          this.bigscreenHeight = this.dashboard.height;
        }
        this.widgetOptions.setup.forEach((el) => {
          if (el.name == "width") {
            el.value = this.bigscreenWidth;
          } else if (el.name == "height") {
            el.value = this.bigscreenHeight;
          } else if (this.dashboard.hasOwnProperty(el.name)) {
            el["value"] = this.dashboard[el.name];
          }
          newSetup.push(el);
        });
        console.log(newSetup);
        this.widgetOptions.setup = newSetup;
      } else {
        for (let i = 0; i < this.widgets.length; i++) {
          if (this.widgetIndex == i) {
            this.widgets[i].value[key] = cloneDeep(val);
            this.setDefaultValue(this.widgets[i].options[key], val);
          }
        }
      }
    },
    setDefaultValue(options, val) {
      for (let i = 0; i < options.length; i++) {
        if (isObject(options[i])) {
          for (const k in val) {
            if (options[i].name == k) {
              options[i].value = val[k];
            }
          }
        } else if (Array.isArray(options[i])) {
          for (let j = 0; j < options[i].length; j++) {
            const list = options[i][j].list;
            for (let z = 0; z < list.length; z++) {
              for (const k in val) {
                if (list[z].name == k) {
                  list[z].value = val[k];
                }
              }
            }
          }
        }
      }
    },
  },
};
// TODO @AI：unocss？
// TODO @AI：代码风格要优化下么？
</script>

<style lang="scss" scoped>
.no-permission {
  width: 100%;
}
</style>
