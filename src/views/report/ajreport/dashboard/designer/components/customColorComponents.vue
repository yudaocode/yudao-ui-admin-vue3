<!--
 * @Descripttion: 组件右键菜单
 * @Author: qianlishi
 * @Date: 2021-6-25 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2021-12-13 17:38:44
-->
<template>
  <div>
    <el-button type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />新增</el-button
    >
    <el-table :data="formData" style="width: 100%">
      <el-table-column prop="color" label="颜色" align="center">
        <template #default="scope">
          <span class="color-box" :style="{ background: scope.row.color }"></span>
        </template>
      </el-table-column>
      <el-table-column label="位置" align="center">
        <template #default="scope">
          <span class="editor" @click="handleEditorClick(scope.$index, scope.row)">
            <Icon icon="ep:edit" /> 编辑
          </span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <span class="editor" @click="handleDeleteClick(scope.$index, scope.row)">
            <Icon icon="ep:delete" /> 删除
          </span>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog title="新增" v-model="dialogVisible" width="30%" :before-close="handleClose">
      <el-form @submit.prevent>
        <el-form-item label="颜色">
          <el-input v-model="colorValue" style="width: 200px" placeholder="请输入颜色" size="small">
            <template #append>
              <el-color-picker v-model="colorValue" :predefine="predefineColors" size="small" />
            </template>
          </el-input>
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
export default {
  name: 'CustomColorComponents',
  props: {
    formData: Array
  },
  emits: ['update:formData', 'input', 'change'],
  data() {
    return {
      predefineColors: [
        '#ff4500',
        '#ff8c00',
        '#ffd700',
        '#90ee90',
        '#00ced1',
        '#1e90ff',
        '#c71585'
      ],
      colorValue: '',
      dialogVisible: false,
      flag: true, // true 新增， false 编辑
      indexEditor: -1 // 编辑第几个数据
    }
  },
  mounted() {},
  methods: {
    // 弹出框关闭
    handleClose() {
      this.dialogVisible = false
      this.colorValue = ''
    },
    // 新增
    handleAddClick() {
      this.colorValue = ''
      this.flag = true
      this.dialogVisible = true
    },
    // 确定
    handleSaveClick() {
      if (this.flag) {
        // 新增
        const obj = {
          color: this.colorValue
        }
        this.formData.push(obj)
        this.dialogVisible = false
      } else {
        // 编辑
        this.formData[this.indexEditor].color = this.colorValue
        this.dialogVisible = false
      }
      this.$emit('update:formData', this.formData)
      this.$emit('input', this.formData)
      this.$emit('change', this.formData)
    },
    // 编辑
    handleEditorClick(index, row) {
      this.flag = false
      this.colorValue = row.color
      this.dialogVisible = true
      this.indexEditor = index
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
  .color-box {
    .title {
      display: flex;
      flex-direction: row;
    }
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

  .el-color-picker--small,
  .el-color-picker--small .el-color-picker__trigger {
    width: 23px;
    height: 23px;
  }

  .el-dialog {
    background: #1b1e25;

    .el-dialog__title {
      color: #fff;
    }
  }

  .color-box {
    display: inline-block;
    width: 20px;
    height: 20px;
    border-radius: 5px;
  }

  .editor {
    color: #409eff;
    cursor: pointer;
  }
}
</style>
