<template>
  <div class="component-linkage">
    <el-button
      type="primary"
      size="small"
      :disabled="formData.length === layerWidget.length - 1"
      plain
      @click="handleAddClick"
    >
      <Icon icon="ep:plus" />
      新增
    </el-button>
    <el-table :data="formData" style="width: 100%">
      <el-table-column label="被联动组件名" align="left">
        <template #default="scope">
          <div class="button-name" v-text="scope.row.widgetValue.split('-$-')[1]"></div>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <span class="editor" @click="handleEditorClick(scope.$index, scope.row)">
            <Icon icon="ep:edit" /> 编辑
          </span>
          <span class="delete" @click="handleDeleteClick(scope.$index, scope.row)">
            <Icon icon="ep:delete" /> 删除
          </span>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      :title="isAddFlag ? '新增' : '修改'"
      v-model="dialogVisible"
      width="30%"
      :before-close="handleClose"
    >
      <el-form ref="myForm" :model="linkageForm" label-width="100px" @submit.prevent>
        <el-form-item label="被联动的组件">
          <el-select
            v-model="linkageForm.widgetValue"
            size="small"
            clearable
            placeholder="请选择"
            @change="handleChange"
          >
            <el-option
              v-for="(item, index) in layerWidget"
              :key="item.widgetId"
              :disabled="widgetIndex === index || widgetIdList.includes(index)"
              :label="item.label"
              :value="`${item.widgetId}-$-${item.label}-$-${index}`"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-show="linkageForm.widgetValue" class="params-form-item" label="参数配置">
          <div class="params-config">
            <div v-for="item in linkageForm.paramsConfig" :key="item.originKey" class="item-config">
              <div class="label">{{ item.originKey }}</div>
              <div class="value">
                <el-select v-model="item.targetKey" size="small" clearable placeholder="请选择">
                  <el-option
                    v-for="paramKey in currentTargetParams"
                    :key="paramKey"
                    :label="paramKey"
                    :value="paramKey"
                  />
                </el-select>
              </div>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button size="small" @click="handleClose">取 消</el-button>
          <el-button size="small" type="primary" @click="handleSaveClick">确 定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
// TODO @AI：代码风格，要改成 vue3 么？
// TODO @AI：unocss？
import { getOneConfigByCode } from '../linkageLogic'
export default {
  name: 'ComponentLinkage',
  components: {},
  props: {
    formData: {
      type: Array,
      default: () => []
    },
    layerWidget: {
      // 当前设计器中所有组件的名称
      type: Array,
      default: () => []
    },
    widgetParamsConfig: {
      // 当前设计器中所有组件的的数据集配置
      type: Array,
      default: () => []
    },
    widgetIndex: {
      // 当前操作的组件下标
      require: true,
      type: Number,
      default: -1
    }
  },
  emits: ['update:formData', 'input', 'change'],
  data() {
    return {
      isAddFlag: true, // true 新增， false 编辑
      indexEditor: -1, // 编辑第几个数据
      linkageForm: {
        widgetValue: '', // 选中的组件的名字
        paramsConfig: []
      },
      dialogVisible: false // 显示弹窗
    }
  },
  computed: {
    targetIndex() {
      // 当前选择联动的目标组件的下标
      if (!this.linkageForm.widgetValue) return -1
      return +this.linkageForm.widgetValue.split('-$-')[2]
    },
    currentTargetParams() {
      // 当前选择联动的目标组件的数据集参数
      try {
        return Object.keys(this.widgetParamsConfig[this.targetIndex].dynamicData.contextData)
      } catch (error) {
        return []
      }
    },
    widgetIdList() {
      return this.formData.map((item) => {
        return +item.widgetValue.split('-$-')[0]
      })
    }
  },
  watch: {
    widgetIndex: {
      handler(val) {
        if (val !== -1) {
          this.initFormDynamicData()
        }
      },
      immediate: true
    }
  },
  created() {},
  mounted() {},
  methods: {
    // 重置对象
    initFormDynamicData() {
      let paramsKey = []
      const dynamicParamsWidget = ['widgetButtonGroup', 'widget-table']
      // Vue 3 里监听回调抛错会中断整个表单的更新（Vue 2 只打印）：删除组件后下标可能暂时越界，先判空
      const currentWidget = this.layerWidget[this.widgetIndex]
      if (!currentWidget) return
      if (dynamicParamsWidget.includes(currentWidget.code)) {
        // 参数不确定的 通过消息接收
        paramsKey = currentWidget.paramsKeys || []
      } else {
        const widgetConfigTemp = getOneConfigByCode(currentWidget.code)
        if (!widgetConfigTemp) return
        // console.log('this.layerWidget[this.widgetIndex---', this.layerWidget, '  ---  ', this.widgetIndex)
        paramsKey = widgetConfigTemp.paramsKey
      }
      this.linkageForm = {
        widgetValue: '', // 选中的组件的名字
        paramsConfig: paramsKey.map((item) => {
          return {
            originKey: item,
            targetKey: ''
          }
        })
      }
    },
    handleChange(val) {
      //判断当前源联动组件是否是按钮
      const currentWidget = this.layerWidget[this.widgetIndex]
      if (currentWidget && 'widget-button' === currentWidget.code) {
        //根据目标组件的参数个数来确定按钮组件的参数个数
        this.linkageForm.paramsConfig = [] //每次切换都置空
        let paramKeys = Object.keys(
          this.widgetParamsConfig[this.targetIndex].dynamicData.contextData
        )
        paramKeys.forEach((param) => {
          this.linkageForm.paramsConfig.push({
            originKey: param,
            targetKey: ''
          })
        })
        //把参数传给button组件的表单
        //this.layerWidget[this.widgetIndex].setFormData(paramKeys);
      }
    },
    // 弹出框关闭
    handleClose() {
      this.dialogVisible = false
      this.buttonLabel = ''
      this.initFormDynamicData()
    },
    // 新增按钮
    handleAddClick() {
      this.buttonLabel = ''
      this.initFormDynamicData()
      this.isAddFlag = true
      this.dialogVisible = true
    },
    // 修改按钮
    handleEditorClick(index, row) {
      this.isAddFlag = false
      this.linkageForm = JSON.parse(JSON.stringify(this.formData[index]))
      this.dialogVisible = true
      this.indexEditor = index
    },
    // 删除
    handleDeleteClick(index) {
      this.formData.splice(index, 1)
      this.$emit('update:formData', this.formData)
      this.$emit('input', this.formData)
      this.$emit('change', this.formData)
    },
    // 确定
    handleSaveClick() {
      const obj = JSON.parse(JSON.stringify(this.linkageForm))
      if (this.isAddFlag) {
        // 新增
        this.formData.push(obj)
        this.dialogVisible = false
      } else {
        // 编辑
        this.formData[this.indexEditor] = obj
        this.dialogVisible = false
      }
      this.$emit('update:formData', this.formData)
      this.$emit('input', this.formData)
      this.$emit('change', this.formData)
    }
  }
}
</script>
<style lang="scss">
.aj-dashboard-designer {
  .component-linkage {
    .button-name {
      width: 80px;
      height: 30px;
      line-height: 30px;
      color: #a9b2bc;
      text-align: center;
      border: 1px solid #23466f;
      border-radius: 4px;
      box-shadow: 0 0 3px #23466f inset;
    }

    .editor,
    .delete {
      color: #409eff;
      cursor: pointer;
    }

    .delete {
      margin-left: 10px;
    }

    .el-table,
    .el-table__expanded-cell,
    .el-table th,
    .el-table tr {
      color: #859094 !important;
      background-color: transparent !important;
    }

    .el-table td,
    .el-table th.is-leaf {
      line-height: 26px;
      border-bottom: none;
    }

    .el-table tbody tr:hover > td {
      background-color: #263445 !important;
    }

    .el-table::before {
      height: 0;
    }

    .el-dialog {
      --el-dialog-padding-primary: 0px;

      padding: 0;
      background: #1b1e25;

      /* 与原版一致：蓝色标题栏、白色标题和关闭按钮 */
      .el-dialog__header {
        padding: 16px;
        margin-right: 0;
        background-color: rgb(48 77 167);
      }

      .el-dialog__title {
        color: #fff;
      }

      .el-dialog__headerbtn .el-dialog__close {
        color: #fff;
      }

      .el-dialog__body {
        padding: 20px;
      }

      .el-dialog__footer {
        padding: 0 20px 20px;
      }

      .el-form-item__label {
        color: #c0c4cc;
      }
    }

    .params-form-item {
      margin-top: 20px;
    }

    .params-config {
      width: 100%;
    }

    .item-config {
      display: flex;
      flex-wrap: nowrap;
      align-items: center;
      margin-bottom: 20px;

      .label {
        min-width: 56px;
        margin-right: 20px;
      }

      .value {
        flex: 1;

        .el-select {
          width: 100%;
        }
      }
    }
  }
}
</style>
