// TODO @AI：需要优化下代码么？DONE：W3 把原 support/screenMixins.js 按用途拆开：取数、保存、预览、导入导出在本文件；图层、对齐、撤销重做和右键菜单在 layer.js；缩放和标尺回到设计器入口 index.vue。方法体不改（只有导入后清空已选文件改为调用顶部工具栏组件）；改成组合式函数放到 V0 批
/**
 * 设计器的取数和持久化：打开时取大屏详情并按 name 把保存的值填回组件配置，保存、预览、导出 ZIP、导入 ZIP。
 * 由设计器入口 index.vue 混入，用到的 widgets、dashboard、bigscreenWidth 等状态在 index.vue。
 */
import { ElMessage } from "element-plus";
import { getToolByCode } from "@/views/report/ajreport/dashboard/designer/tools/index";
import { isObject } from "@/utils/is";
import { cloneDeep } from "lodash-es";
import * as DashboardApi from "@/api/report/ajreport/dashboard";

export default {
  data() {
    return {
      reportCode: this.$route.query.reportCode,
      dataLoaded: false, // 初始数据是否已取回；未取回前保存会用空画布覆盖库里的组件
      saving: false, // 保存请求进行中，防止连点产生并发保存（后端先删后插，并发会报「数据已被他人修改」）
      dashboardVersion: null, // 大屏版本号（乐观锁）：取自详情，保存成功后换成接口返回的新版本号；尚未保存过为空
    }
  },
  created() {
    // 没有设计权限时（index.vue 里判断）不取数
    if (this.hasDesignPermission === false) return;
    this.getData();
  },
  methods: {
    // 初始化接口数据
    async getData() {
      let data;
      try {
        data = await DashboardApi.getDashboard(this.reportCode);
      } catch {
        return; // 失败时宿主请求封装已提示，画布保持原样（首次加载失败时 dataLoaded 仍为 false，挡住保存）
      }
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
        const tool = cloneDeep(getToolByCode(widget.type));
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
          if (isObject(item) && key == item.name) {
            item.value = objValue[key]
          }
          if (Array.isArray(item)) {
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
        this.dashboardVersion = await DashboardApi.saveDashboard(screenData);
        return ElMessage.success("保存成功！");
      } catch {
        // 提示已由宿主请求封装弹出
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
      DashboardApi.exportDashboard(param).then((res) => {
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
      }, () => {
        // 失败时宿主请求封装已弹出提示
      });
    },
    // el-upload 的 http-request：POST /report/aj/dashboard/import，表单字段 reportCode、file
    // 导入按钮在顶部工具栏 DesignerToolbar.vue 里，上传控件也在那边，这里通过它清空已选文件
    async handleUpload(options) {
      let imported = false;
      try {
        await DashboardApi.importDashboard(this.reportCode, options.file);
        imported = true;
      } catch {
        // 失败时宿主请求封装已弹出具体原因（如「导入文件不合法：缺少 dashboard.json」），这里不再补弹。画布保持原样。
      }
      if (this.$refs.toolbar) this.$refs.toolbar.clearImportFiles();
      if (!imported) return;
      await this.getData();
      this.resetSelectionAfterWidgetsReplaced(); // 导入前选中的组件已被换掉，清掉选中框
      return ElMessage.success('导入成功！')
    },
  }
}
