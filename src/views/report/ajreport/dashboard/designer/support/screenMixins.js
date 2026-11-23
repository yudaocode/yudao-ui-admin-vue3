// TODO @AI：需要优化下代码么？
import { markRaw } from "vue";
import { ElMessage } from "element-plus";
import { Revoke } from "@/views/report/ajreport/dashboard/designer/support/revoke";
import { getToolByCode } from "@/views/report/ajreport/dashboard/designer/tools/index";
import {
  insertDashboard,
  detailDashboard,
  exportDashboard,
  importDashboard,
} from "@/views/report/ajreport/dashboard/designer/support/api";
const mixin = {
  data() {
    return {
      reportCode: this.$route.query.reportCode,
      revoke: null, //处理历史记录
      rightClickIndex: -1,
      rightClickWidget: null,
      dataLoaded: false, // 初始数据是否已取回；未取回前保存会用空画布覆盖库里的组件
      saving: false, // 保存请求进行中，防止连点产生并发保存（后端先删后插，并发会报「数据已被他人修改」）
      dashboardVersion: null, // 大屏版本号（乐观锁）：取自详情，保存成功后换成接口返回的新版本号；尚未保存过为空
    }
  },
  computed: {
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
  },
  created() {
    this.revoke = markRaw(new Revoke());
    // 没有设计权限时（index.vue 里判断）不取数
    if (this.hasDesignPermission === false) return;
    this.getData();
  },
  methods: {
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
    // 初始化接口数据
    async getData() {
      const { code, data } = await detailDashboard(this.reportCode);
      if (code != 200) return;
      this.widgets = this.initWidgetsData(data);
      this.dashboardVersion = data.dashboard && data.dashboard.version != null ? data.dashboard.version : null;
      this.dashboard = this.initScreenData(data.dashboard);
      this.bigscreenWidth = this.dashboard.width;
      this.bigscreenHeight = this.dashboard.height;
      this.dataLoaded = true;
    },
    // 组件数据
    initWidgetsData(data) {
      const widgets = data.dashboard ? data.dashboard.widgets : [];
      const widgetsData = [];
      for (let i = 0; i < widgets.length; i++) {
        const widget = widgets[i]
        const { setup, data, position } = { ...widget.value }
        const obj = {
          type: widget.type,
          value: { setup, data, position }
        };
        const tool = this.deepClone(getToolByCode(widget.type));
        if (!tool) {
          const message = "暂未提供该组件或该组件下线了，组件code: " + widget.type;
          if (import.meta.env.DEV) {
            ElMessage.error(message);
          }
          continue; // 找不到就跳过，避免整个报表都加载不出来
        }
        obj.options = this.setDefaultWidgetConfigValue(widget.value, tool.options);
        obj.value.widgetId = obj.value.setup.widgetId;
        widgetsData.push(obj);
      }
      return widgetsData;
    },
    // 重写默认数据
    setDefaultWidgetConfigValue(data, option) {
      this.setConfigValue(data.setup, option.setup)
      this.setConfigValue(data.position, option.position)
      this.setConfigValue(data.data, option.data)
      return option;
    },
    setConfigValue(objValue, setup) {
      Object.keys(objValue || {}).forEach(key => {
        setup.forEach(item => {
          if (this.isObjectFn(item) && key == item.name) {
            item.value = objValue[key]
          }
          if (this.isArrayFn(item)) {
            item.forEach(itemChild => {
              itemChild.list.forEach(el => {
                if (key == el.name) {
                  el.value = objValue[key]
                }
              })
            })
          }
        })
      })
    },
    // 大屏数据
    initScreenData(data) {
      const optionScreen = getToolByCode("screen").options;
      this.setConfigValue(data, optionScreen.setup)
      this.setOptionsOnClickScreen();
      return {
        backgroundColor:
          (data && data.backgroundColor) || (!data ? "#1e1e1e" : ""),
        backgroundImageUrl: (data && data.backgroundImageUrl) || "",
        height: (data && data.height) || "1080",
        title: (data && data.title) || "",
        width: (data && data.width) || "1920",
      };
    },
    // 保存数据
    async saveData() {
      if (this.saving) return; // 上一次保存还没返回
      if (!this.dataLoaded) {
        // 初始数据还没取回（取数慢或失败）：此时保存会把库里已有的组件整体覆盖掉
        return ElMessage.warning("大屏数据尚未加载完成，请稍后再保存");
      }
      if (!this.widgets || this.widgets.length == 0) {
        return ElMessage.error("请添加组件");
      }
      const { title, width, height, backgroundColor, backgroundImageUrl, refreshSeconds } = { ...this.dashboard }
      const screenData = {
        reportCode: this.reportCode,
        dashboard: { title, width: Number(width), height: Number(height), backgroundColor, backgroundImageUrl, refreshSeconds, version: this.dashboardVersion },
        widgets: this.widgets,
      };
      screenData.widgets.forEach((widget) => {
        widget.value.setup.widgetId = widget.value.widgetId;
        widget.value.setup.widgetCode = widget.type
      });
      this.saving = true;
      try {
        // 失败时宿主请求封装已弹出错误提示（取消的请求除外），这里只在成功时提示
        // 版本冲突（别人已保存或导入）时后端返回「数据已被他人修改，请刷新后重试」，不更新本地版本号
        const { code, data } = await insertDashboard(screenData);
        if (code == "200") {
          this.dashboardVersion = data;
          return ElMessage.success("保存成功！");
        }
      } finally {
        this.saving = false;
      }
    },
    // 预览
    viewScreen() {
      let routeUrl = this.$router.resolve({
        path: "/report/aj/dashboard/viewer",
        query: { reportCode: this.reportCode },
      });
      window.open(routeUrl.href, "_blank");
    },
    async exportDashboard(val) {
      const fileName = this.reportCode + ".zip";

      const param = {
        reportCode: this.reportCode,
        showDataSet: val,
      };
      exportDashboard(param).then((res) => {
        // 失败时 api 返回 'error'（宿主请求封装已弹出提示）
        if (!(res instanceof Blob)) return;
        const blob = new Blob([res], { type: "application/octet-stream" });
        if (window.navigator.msSaveOrOpenBlob) {
          //msSaveOrOpenBlob方法返回bool值
          navigator.msSaveBlob(blob, fileName); //本地保存
        } else {
          const link = document.createElement("a"); //a标签下载
          link.href = window.URL.createObjectURL(blob);
          link.download = fileName;
          link.click();
          window.URL.revokeObjectURL(link.href);
        }
      });
    },
    // widgets 整体被换掉（导入、撤销、重做）后，原来的选中状态和右侧配置面板还指向旧对象：
    // 面板仍显示旧组件的配置，改值会按旧下标写到换进来的新组件上（原版同样有这个问题）。统一回到大屏配置、清掉选中框
    resetSelectionAfterWidgetsReplaced() {
      this.selectedWidgets = [];
      this.kuangSelectFlag = false;
      this.$nextTick(() => {
        this.handleMouseDown(); // 取消画布上所有组件的选中框
        this.setOptionsOnClickScreen(); // 右侧面板切到大屏配置
      });
    },
    handleUndo() {
      const record = this.revoke.undo();
      if (!record) return false;
      this.widgets = record;
      this.resetSelectionAfterWidgetsReplaced();
    },
    handleRedo() {
      const record = this.revoke.redo();
      if (!record) return false;
      this.widgets = record;
      this.resetSelectionAfterWidgetsReplaced();
    },
    // el-upload 的 http-request：POST /report/aj/dashboard/import，表单字段 reportCode、file
    async handleUpload(options) {
      const { code } = await importDashboard({
        reportCode: this.reportCode,
        file: options.file,
      });
      if (this.$refs.upload) this.$refs.upload.clearFiles();
      if (code == "200") {
        await this.getData();
        this.resetSelectionAfterWidgetsReplaced(); // 导入前选中的组件已被换掉，清掉选中框
        return ElMessage.success('导入成功！')
      }
      // 失败时宿主请求封装已弹出具体原因（如「导入文件不合法：缺少 dashboard.json」），
      // 这里不再补弹：api 层给的 message 只是 'error'，会多出一条没有信息量的红色提示。画布保持原样。
    },
    // 右键
    rightClick(event, index) {
      this.rightClickIndex = index;
      this.rightClickWidget = this.widgets[index];
      const left = event.clientX;
      const top = event.clientY;
      if (left || top) {
        this.styleObj = {
          left: left + "px",
          top: top + "px",
          display: "block",
        };
      }
      //设置多选和单选的菜单项展示
      document.getElementsByName("singleSelect").forEach(e=>{
        e.style.display= this.selectedWidgets.length >= 2 ?"none":"block";
      });
      document.getElementsByName("mulSelect").forEach(e=>{
        e.style.display= this.selectedWidgets.length >= 2 ?"block":"none";
      })
      this.visibleContentMenu = true;
      return false;
    },
    // 数组 元素互换位置
    swapArr(arr, oldIndex, newIndex) {
      arr[oldIndex] = arr.splice(newIndex, 1, arr[oldIndex])[0];
      return arr;
    },
    // 删除
    deletelayer() {
      let _this = this;
      this.widgets.splice(this.rightClickIndex, 1);
      this.selectedWidgets.forEach(sw=>{
        _this.widgets = _this.widgets.filter(w=>w.value.widgetId !== sw.value.widgetId);
      })
    },
    // 锁定
    lockLayer() {
      const obj = this.widgets[this.rightClickIndex];
      obj.value.position["disabled"] = true;
    },
    // 解除锁定
    noLockLayer() {
      const obj = this.widgets[this.rightClickIndex];
      obj.value.position["disabled"] = false;
    },
    // 复制
    copylayer() {
      if (this.selectedWidgets.length === 1) {
        // 单选复制
        const obj = this.deepClone(this.widgets[this.rightClickIndex]);
        obj.value.position.top += 40; // 复制的元素向右下角偏移一点
        obj.value.position.left += 40;
        obj.value.widgetId = Number(
          Math.random()
            .toString()
            .substr(2)
        ).toString(36);
        this.widgets.splice(this.widgets.length, 0, obj);
        this.$nextTick(() => {
          this.layerClick(null, this.widgets.length - 1); // 复制后定位到最新的组件（源漏传了 event 参数，会抛错）
        });
      } else {
        // 多选复制
        this.handleMouseDown();
        const selectedWidgets = [];
        const selectedWidgetsDom = [];
        this.widgets.filter(c => {
          this.selectedWidgets.filter(d => {
            if (c.value.widgetId === d.value.widgetId) {
              selectedWidgets.push(c)
              selectedWidgetsDom.push(d)
            }
          })
        })
        this.selectedWidgets = [];
        selectedWidgets.map((sw, index) => {
          const newSw = this.deepClone(sw)
          newSw.value.position.left += 100;
          newSw.value.widgetId = Number(
            Math.random()
              .toString()
              .substr(2)
          ).toString(36);
          this.widgets.push(newSw);
          this.$nextTick(() => {
            this.$refs.widgets.map(select => {
              if (select.value.widgetId === newSw.value.widgetId) {
                this.$nextTick(() => {
                  select.$refs.draggable.setActive(true);
                  this.selectedWidgets.push(select);
                });
              }
            })
          })
        })
      }
    },
    // 置顶
    istopLayer() {
      if (this.rightClickIndex + 1 < this.widgets.length) {
        const temp = this.widgets.splice(this.rightClickIndex, 1)[0];
        this.widgets.push(temp);
      }
      this.widgetIndex = this.widgets.indexOf(this.rightClickWidget);
      this.widgetsClickFocus(this.widgetIndex);
    },
    // 置底
    setlowLayer() {
      if (this.rightClickIndex != 0) {
        this.widgets.unshift(this.widgets.splice(this.rightClickIndex, 1)[0]);
      }
      this.widgetIndex = this.widgets.indexOf(this.rightClickWidget);
      this.widgetsClickFocus(this.widgetIndex);
    },
    // 上移一层
    moveupLayer() {
      if (this.rightClickIndex != 0) {
        this.widgets[this.rightClickIndex] = this.widgets.splice(
          this.rightClickIndex - 1,
          1,
          this.widgets[this.rightClickIndex]
        )[0];
      } else {
        this.widgets.push(this.widgets.shift());
      }
      this.widgetIndex = this.widgets.indexOf(this.rightClickWidget);
      this.widgetsClickFocus(this.widgetIndex);
    },
    // 下移一层
    movedownLayer() {
      if (this.rightClickIndex != this.widgets.length - 1) {
        this.widgets[this.rightClickIndex] = this.widgets.splice(
          this.rightClickIndex + 1,
          1,
          this.widgets[this.rightClickIndex]
        )[0];
      } else {
        this.widgets.unshift(this.widgets.splice(this.rightClickIndex, 1)[0]);
      }
      this.widgetIndex = this.widgets.indexOf(this.rightClickWidget);
      this.widgetsClickFocus(this.widgetIndex);
    },
    //对齐
    alignment(align) {
      if(this.selectedWidgets.length <= 1) {
        ElMessage.error("请至少选择两个组件对齐");
        return;
      }
      console.log("对齐方式：" + align);
      let topWidget = this.selectedWidgets[0]; //最上组件(左右对齐使用)
      let leftWidget = this.selectedWidgets[0]; //最左组件(上下对齐使用)
      let minTop = this.selectedWidgets[0].value.position.top;
      let minLeft = this.selectedWidgets[0].value.position.left;
      //如果是框选的话，以【最上组件】【最左组件】为标准对齐;如果是Ctrl多选方式，则以第一个选中的组件为标准对齐，组合多选以框选逻辑为准
      if(this.kuangSelectFlag){
        for(let i = 0; i< this.selectedWidgets.length; i++){
          let widget = this.selectedWidgets[i];
          if( minTop > widget.value.position.top){
            minTop = widget.value.position.top;
            topWidget = widget;
          }
          if( minLeft > widget.value.position.left){
            minLeft = widget.value.position.left;
            leftWidget = widget;
          }
        }
      }
      for(let i = 0; i< this.selectedWidgets.length; i++){
        let widget = this.selectedWidgets[i];
        this.$refs.widgets.forEach(w=>{
          if(w.value.widgetId === widget.value.widgetId){
            w.$refs.draggable.setActive(false);
          }
        });
        this.widgets.forEach(w=>{
          if(w.value.widgetId === widget.value.widgetId){
            switch (align){
              case "left":  //左对齐
                w.value.position.left = topWidget.value.position.left;
                break;
              case "right":  //右对齐
                w.value.position.left = topWidget.value.position.left + topWidget.value.position.width - w.value.position.width;
                break;
              case "horizontal_center":  //左右居中对齐
                w.value.position.left = topWidget.value.position.left + topWidget.value.position.width/2 - w.value.position.width /2;
                break;
              case "top":  //上对齐
                w.value.position.top = leftWidget.value.position.top;
                break;
              case "bottom":  //下对齐
                w.value.position.top = leftWidget.value.position.top + leftWidget.value.position.height - w.value.position.height;
                break;
              case "vertical_center":  //上下居中对齐
                w.value.position.top = leftWidget.value.position.top + leftWidget.value.position.height/2 - w.value.position.height /2;
                break;
            }
          }
        });
      }
      this.selectedWidgets = [];
      if(this.rect){
        document.getElementById("workbench").removeChild(this.rect);
      }
      this.kuangSelectFlag = false;
    }
  }
}

export default mixin
