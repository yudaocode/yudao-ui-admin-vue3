<template>
  <div>
    <el-input clearable v-model.trim="ImgUrl" size="small" @change="changeInput">
      <template #append>
        <i class="iconfont iconfolder-o" @click="openFileDialog"></i>
      </template>
    </el-input>
    <!-- 将弹窗移到外层，并添加必要的属性 -->
    <el-dialog
      title="图片选择"
      width="60%"
      :close-on-click-modal="false"
      v-model="isShow"
      :before-close="closeDialog"
      :append-to-body="true"
      class="image-select-dialog"
    >
      <div v-if="isShow">
        <div style="margin-bottom: 20px">
          <el-upload
            ref="upload"
            accept="image/*"
            :http-request="handleUploadRequest"
            :show-file-list="false"
            :limit="1"
            style="display: inline-block; margin-right: 12px; vertical-align: top"
          >
            <el-button type="primary"> <Icon icon="ep:upload" />文件上传 </el-button>
          </el-upload>
          <el-button type="primary" @click="submitSelect">提交</el-button>
          <el-button @click="closeDialog">取消</el-button>
        </div>

        <div class="main_part">
          <div class="page_main">
            <el-table
              ref="tables"
              class="elTable"
              :data="records"
              border
              highlight-current-row
              @row-dblclick="handleSelectionDblclick"
              @current-change="handleCurrentRowChange"
            >
              <el-table-column label="序号" width="80" align="center">
                <template #default="scope">
                  {{ (queryParams.pageNo - 1) * queryParams.pageSize + scope.$index + 1 }}
                </template>
              </el-table-column>

              <template v-for="(item, index) in option.columns" :key="index">
                <el-table-column
                  v-if="item.tableHide != true && item.columnType != 'expand'"
                  :prop="item.field"
                  :label="item.label"
                  :min-width="item.minWidth || 110"
                  align="center"
                >
                  <template #default="scope">
                    <div v-if="item.columnType === 'imgPreview'">
                      <el-image
                        style="width: 120px; height: 80px"
                        fit="contain"
                        :src="scope.row[item.field]"
                        :preview-src-list="[scope.row[item.field]]"
                        preview-teleported
                      />
                    </div>
                    <span v-else>{{ scope.row[item.field] }}</span>
                  </template>
                </el-table-column>
              </template>
            </el-table>

            <div class="pagination">
              <el-pagination
                v-show="total > 0"
                background
                v-model:current-page="queryParams.pageNo"
                :page-sizes="[10, 20, 30, 50]"
                :page-size="queryParams.pageSize"
                layout="total, sizes, prev, pager, next, jumper"
                :total="total"
                @size-change="handleSizeChange"
                @current-change="handleCurrentChange"
              />
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
// TODO @AI：代码风格，要改成 vue3 么？
// TODO @AI：unocss？
import { ElMessage } from 'element-plus'
import * as FileApi from '@/api/infra/file'
import { useUpload } from '@/components/UploadFile/src/useUpload'
export default {
  name: 'ImageSelect',
  components: {},
  props: {
    value: {
      type: String,
      default: ''
    }
  },
  emits: ['update:value', 'input', 'change'],
  data() {
    return {
      ImgUrl: '',
      isShow: false,
      // 查询表单提交的值
      queryParams: {
        showMoreSearch: false, // 是否展开更多搜索条件
        pageNo: 1,
        pageSize: 10,
        order: '',
        sort: ''
      },
      currentRow: null, // 表格中当前选中的记录
      highlightRowStyle: null,
      records: [], // 接口返回的记录列表
      total: 0, // 接口返回的总条数
      rowIdList: [],
      option: {
        // 使用菜单做为页面标题
        title: '文件管理',
        // 详情页中输入框左边文字宽度
        labelWidth: '120px',
        // 表格列
        columns: [
          {
            label: '',
            field: 'id',
            primaryKey: true, // 根据主键查询详情或者根据主键删除时, 主键的
            tableHide: true // 表格中不显示
          },
          {
            // 以下为表格的配置
            label: '图片缩略图', // 列名称，必填
            field: 'url', // 字段名，必填
            columnType: 'imgPreview' // 图片     不设置默认text
          }
        ]
      },
      selectedId: '' // 用于radio选中
    }
  },
  watch: {
    value: {
      handler(val) {
        this.ImgUrl = val || '' // 添加这个 watch
      },
      immediate: true // 确保组件创建时就执行
    }
  },
  created() {
    this.ImgUrl = this.value
  },
  methods: {
    openFileDialog() {
      this.isShow = true
      this.handleQueryPageList()
    },
    // 页码改变
    handleCurrentChange(pageNo) {
      this.queryParams.pageNo = pageNo
      this.handleQueryPageList()
    },
    // 每页size改变时
    handleSizeChange(val) {
      this.queryParams.pageNo = 1
      this.queryParams.pageSize = val
      this.handleQueryPageList()
    },
    // 列表查询：宿主文件服务的图片分页
    async handleQueryPageList() {
      let data
      try {
        data = await FileApi.getFilePage({
          pageNo: this.queryParams.pageNo,
          pageSize: this.queryParams.pageSize,
          type: 'image'
        })
      } catch {
        return // 失败时宿主请求封装已提示，列表保持原样
      }
      this.records = data.list
      this.total = data.total
    },
    // el-upload 的 http-request：上传走宿主文件服务，成功后刷新列表
    async handleUploadRequest(options) {
      let uploaded = false
      try {
        // 上传后马上刷新文件列表：前端直连上传时要等文件登记完成，否则新图还不在列表里
        await useUpload(undefined, { waitForFileRecord: true }).httpRequest({
          file: options.file,
          filename: options.file.name
        })
        uploaded = true
      } catch (error) {
        ElMessage.error(error?.message || '上传失败！')
      }
      // 清除 el-upload 组件中的文件
      if (this.$refs.upload) this.$refs.upload.clearFiles()
      if (uploaded) {
        // 触发查询按钮
        this.handleQueryPageList()
      }
    },
    handleCurrentRowChange(currentRow) {
      this.currentRow = currentRow
      this.selectedId = currentRow ? currentRow.id : ''
    },
    // 双击
    handleSelectionDblclick(row) {
      this.currentRow = row
      this.submitSelect()
    },
    submitSelect() {
      if (!this.currentRow) {
        ElMessage.warning('请选择图片')
        return
      }
      this.ImgUrl = this.currentRow.url
      this.$emit('update:value', this.currentRow.url)
      this.$emit('input', this.currentRow.url)
      this.$emit('change', this.currentRow.url)
      this.closeDialog()
    },
    changeInput(e) {
      if (e) {
        this.ImgUrl = e
      } else {
        this.ImgUrl = '' // 直接设置为空字符串
      }
      this.$emit('update:value', this.ImgUrl)
      this.$emit('input', this.ImgUrl)
      this.$emit('change', this.ImgUrl)
    },
    // 弹窗关闭之前需要执行的逻辑
    closeDialog() {
      this.records = []
      this.total = 0
      this.isShow = false
      this.currentRow = null
    }
  }
}
</script>

<style lang="scss">
.aj-dashboard-designer {
  .file {
    position: absolute;
    top: 0;
    right: 0;
    width: 100%;
    padding: 100%;
    opacity: 0;
  }

  .el-input-group__append,
  .el-input-group__prepend {
    padding: 0 10px !important;
    overflow: hidden;
  }

  .el-input-group__append .iconfont {
    font-size: 12px;
  }
}

/* 弹窗挂在 body 下（append-to-body），样式限定在弹窗自己的类名下 */
.image-select-dialog {
  /* 与原版一致：深色弹窗、蓝色标题栏 */
  --el-dialog-padding-primary: 0px;
  --el-bg-color: #1b1e25;
  --el-fill-color-blank: #1b1e25;
  --el-text-color-primary: #c0c4cc;
  --el-text-color-regular: #c0c4cc;
  --el-border-color-lighter: #2b3a52;
  --el-table-bg-color: transparent;
  --el-table-tr-bg-color: transparent;
  --el-table-header-bg-color: transparent;
  --el-table-row-hover-bg-color: #263445;
  --el-table-border-color: #2b3a52;
  --el-table-header-text-color: #c0c4cc;
  padding: 0;
  background: #1b1e25;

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
    max-height: calc(90vh - 120px);
    padding: 20px;
    overflow-y: auto;
  }

  /* 表格当前行 */
  .el-table__body tr.current-row > td.el-table__cell {
    color: #fff !important;
    background-color: #409eff !important;
  }

  .pagination {
    margin-top: 20px;
    text-align: right;
  }
}
</style>
