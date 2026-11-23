/**
 * 设计器的图层操作：右键菜单（删除、锁定、复制、置顶置底、上下移、对齐）、图层栏拖动排序、撤销重做。
 * 从原 support/screenMixins.js 拆出（W3），方法体不改。由设计器入口 index.vue 混入；
 * 用到的 widgets、widgetIndex 在 index.vue，selectedWidgets、kuangSelectFlag、rect 和选中相关方法在 selection.js。
 */
import { markRaw } from "vue";
import { ElMessage } from "element-plus";
import { Revoke } from "@/views/report/ajreport/dashboard/designer/support/revoke";
import { cloneDeep } from "lodash-es";

export default {
  data() {
    return {
      revoke: null, //处理历史记录
      rightClickIndex: -1,
      rightClickWidget: null,
      // 右键菜单的位置和是否显示
      styleObj: {
        left: 0,
        top: 0,
      },
      visibleContentMenu: false,
    }
  },
  created() {
    this.revoke = markRaw(new Revoke());
  },
  methods: {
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
    // 图层栏拖动排序后，画布上的组件按同样的两个下标互换
    datadragEnd(evt) {
      evt.preventDefault();
      this.widgets = this.swapArr(this.widgets, evt.oldIndex, evt.newIndex);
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
        const obj = cloneDeep(this.widgets[this.rightClickIndex]);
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
          const newSw = cloneDeep(sw)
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
