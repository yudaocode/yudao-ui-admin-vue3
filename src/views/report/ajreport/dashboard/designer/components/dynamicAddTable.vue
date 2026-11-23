<template>
  <div>
    <el-button type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />新增</el-button
    >
    <el-table :data="formData" style="width: 100%">
      <el-table-column prop="name" label="名称" width="60" />
      <el-table-column prop="key" label="key值" width="70" />
      <el-table-column prop="width" label="宽度" width="50" />
      <el-table-column label="操作" width="90">
        <template #default="scope">
          <div class="button-group">
            <el-button
              @click="handleEditorClick(scope.$index, scope.row)"
              link
              type="primary"
              size="small"
              >编辑</el-button
            >
            <el-button
              link
              type="primary"
              size="small"
              @click="handleDeleteClick(scope.$index, scope.row)"
              >删除</el-button
            >
          </div>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog title="新增" v-model="dialogVisible" width="30%" :before-close="handleClose">
      <el-form :model="rowFormData" label-width="50px" @submit.prevent>
        <el-form-item label="名称:">
          <el-input v-model.trim="rowFormData['name']" placeholder="请输入名称" size="small" />
        </el-form-item>
        <el-form-item label="key值:">
          <el-input v-model.trim="rowFormData['key']" placeholder="请输入key值" size="small" />
        </el-form-item>
        <el-form-item label="宽度:">
          <el-input v-model.trim="rowFormData['width']" placeholder="请输入宽度" size="small" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button size="small" @click="dialogVisible = false">取 消</el-button>
          <el-button size="small" type="primary" @click="handleSaveClick">确 定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>
<script>
// TODO @AI：代码风格，要改成 vue3 么？
// TODO @AI：unocss？
import widgetMixin from '@/views/report/ajreport/dashboard/designer/support/widgetMixin'
export default {
  mixins: [widgetMixin],
  props: {
    formData: Array
  },
  emits: ['update:formData', 'input', 'change'],
  data() {
    return {
      dialogVisible: false,
      rowFormData: {
        name: '',
        key: '',
        width: ''
      },
      flag: true, // true 新增， false 编辑
      indexEditor: -1, // 编辑第几个数据
      tableData: []
    }
  },
  methods: {
    // 新增
    handleAddClick() {
      this.rowFormData = {}
      this.flag = true
      this.dialogVisible = true
    },
    // 编辑
    handleEditorClick(index, row) {
      this.flag = false
      this.rowFormData = this.deepClone(row)
      this.indexEditor = index
      this.dialogVisible = true
    },
    // 关闭
    handleClose() {
      this.dialogVisible = false
    },
    // 保存
    handleSaveClick() {
      if (this.flag) {
        // 新增
        this.formData.push(this.rowFormData)
        this.dialogVisible = false
      } else {
        // 编辑
        this.formData[this.indexEditor] = this.rowFormData
        this.formData[this.indexEditor] = this.rowFormData
        this.dialogVisible = false
      }
      this.$emit('update:formData', this.formData)
      this.$emit('input', this.formData)
      this.$emit('change', this.formData)
    },
    // 删除
    handleDeleteClick(index) {
      this.formData.splice(index, 1)
      this.$emit('update:formData', this.formData)
      this.$emit('input', this.formData)
      this.$emit('change', this.formData)
    }
  }
}
</script>
<style lang="scss">
.aj-dashboard-designer {
  ::-webkit-scrollbar-track-piece {
    background-color: transparent;
  }

  .el-table__body-wrapper::-webkit-scrollbar {
    width: 0; // 横向滚动条
    height: 8px; // 纵向滚动条 必写
  }
  // 滚动条的滑块
  .el-table__body-wrapper::-webkit-scrollbar-thumb {
    background-color: rgb(144 146 152 / 30%);
    border-radius: 5px;
  }

  .el-table,
  .el-table__expanded-cell,
  .el-table th,
  .el-table tr {
    font-size: 12px !important;
    color: #859094 !important;
    background-color: transparent !important;
  }

  .el-table td,
  .el-table th.is-leaf {
    line-height: 26px;
    border-bottom: none;
  }

  .el-table td.el-table__cell,
  .el-table th.el-table__cell.is-leaf {
    border-bottom: 0;
  }

  .el-table tbody tr:hover {
    background-color: #263445 !important;
  }

  .el-table tbody tr:hover > td {
    background-color: #263445 !important;
  }

  .el-table::before {
    height: 0;
  }

  .button-group .el-button {
    padding: 0;
  }
}
</style>
