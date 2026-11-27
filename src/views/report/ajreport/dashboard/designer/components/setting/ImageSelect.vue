<template>
  <div>
    <!-- 输入时同步回表单值（同表单里的文本输入框），失焦、回车时再提交：切换组件后输入框随表单值换成新组件的地址 -->
    <el-input
      clearable
      :model-value="imgUrl"
      size="small"
      @update:model-value="inputUrl"
      @change="changeInput"
    >
      <template #append>
        <i class="iconfont iconfolder-o" @click="openFileDialog"></i>
      </template>
    </el-input>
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
        <div class="mb-20px">
          <!-- 可一次选多张，每张分别走宿主文件服务上传 -->
          <el-upload
            ref="uploadRef"
            accept="image/*"
            multiple
            :http-request="handleUploadRequest"
            :show-file-list="false"
            class="inline-block mr-12px align-top"
          >
            <el-button type="primary"> <Icon icon="ep:upload" />文件上传 </el-button>
          </el-upload>
          <el-button type="primary" @click="submitSelect">提交</el-button>
          <el-button @click="closeDialog">取消</el-button>
          <span v-if="multiple" class="ml-12px text-12px text-[#c0c4cc]">
            勾选多张时，从当前图片位起按勾选顺序依次填入后面的图片位
          </span>
        </div>

        <div>
          <div>
            <el-table
              :data="records"
              border
              row-key="id"
              highlight-current-row
              @row-dblclick="handleSelectionDblclick"
              @current-change="handleCurrentRowChange"
              @selection-change="handleSelectionChange"
            >
              <!-- 多图位（如轮播图）才可勾选多张；翻页后保留已勾选的 -->
              <el-table-column v-if="multiple" type="selection" width="50" reserve-selection />
              <el-table-column label="序号" width="80" align="center">
                <template #default="scope">
                  {{ (queryParams.pageNo - 1) * queryParams.pageSize + scope.$index + 1 }}
                </template>
              </el-table-column>

              <template v-for="(item, index) in columns" :key="index">
                <el-table-column
                  v-if="item.tableHide != true && item.columnType != 'expand'"
                  :prop="item.field"
                  :label="item.label"
                  :min-width="110"
                  align="center"
                >
                  <template #default="scope">
                    <div v-if="item.columnType === 'imgPreview'">
                      <el-image
                        class="w-120px h-80px"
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

            <div class="mt-20px text-right">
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

<script lang="ts" setup>
import type { UploadInstance, UploadRequestOptions } from 'element-plus'
import * as FileApi from '@/api/infra/file'
import { useUpload } from '@/components/UploadFile/src/useUpload'

defineOptions({ name: 'ImageSelect' })

const props = defineProps({
  value: {
    type: String,
    default: ''
  },
  // 同一表单里有多个图片位（如轮播图）时为 true：可勾选多张，提交时发出 select-multiple（按勾选顺序的地址列表），
  // 由表单从当前图片位起依次填入；单图参数为 false，仍只选一张
  multiple: {
    type: Boolean,
    default: false
  }
})
const emit = defineEmits(['update:value', 'change', 'select-multiple'])

/** 表格列：图片缩略图（id 列不显示） */
const columns = [
  {
    label: '',
    field: 'id',
    primaryKey: true, // 根据主键查询详情或者根据主键删除时, 主键的
    tableHide: true // 表格中不显示
  },
  {
    label: '图片缩略图', // 列名称，必填
    field: 'url', // 字段名，必填
    columnType: 'imgPreview' // 图片     不设置默认text
  }
]

const message = useMessage()
const imgUrl = ref('')
const isShow = ref(false)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10
})
const currentRow = ref<any>(null) // 表格中当前选中的记录
const checkedRows = ref<any[]>([]) // 多图位时勾选的记录，按勾选顺序
const records = ref<any[]>([]) // 接口返回的记录列表
const total = ref(0) // 接口返回的总条数
const uploadRef = ref<UploadInstance>()

watch(
  () => props.value,
  (val) => {
    imgUrl.value = val || ''
  },
  { immediate: true }
)

/** 回传选中的地址 */
const emitValue = (url) => {
  emit('update:value', url)
  emit('change', url)
}

const openFileDialog = () => {
  isShow.value = true
  handleQueryPageList()
}

/** 页码改变 */
const handleCurrentChange = (pageNo) => {
  queryParams.pageNo = pageNo
  handleQueryPageList()
}

/** 每页size改变时 */
const handleSizeChange = (val) => {
  queryParams.pageNo = 1
  queryParams.pageSize = val
  handleQueryPageList()
}

/** 列表查询：宿主文件服务的图片分页 */
const handleQueryPageList = async () => {
  let data
  try {
    data = await FileApi.getFilePage({
      pageNo: queryParams.pageNo,
      pageSize: queryParams.pageSize,
      type: 'image' // 只查图片；分页参数类型 PageParam 里没有这一项
    } as PageParam)
  } catch {
    return // 失败时宿主请求封装已提示，列表保持原样
  }
  records.value = data.list
  total.value = data.total
}

/** el-upload 的 http-request：上传走宿主文件服务，成功后刷新列表 */
const handleUploadRequest = async (options: UploadRequestOptions) => {
  let uploaded = false
  try {
    // 上传后马上刷新文件列表：前端直连上传时要等文件登记完成，否则新图还不在列表里
    await useUpload(undefined, { waitForFileRecord: true }).httpRequest({
      file: options.file,
      filename: options.file.name
    } as UploadRequestOptions)
    uploaded = true
  } catch (error: any) {
    message.error(error?.message || '上传失败！')
  }
  // 清除 el-upload 组件中的文件
  uploadRef.value?.clearFiles()
  if (uploaded) {
    // 触发查询按钮
    handleQueryPageList()
  }
}

const handleCurrentRowChange = (row) => {
  currentRow.value = row
}

const handleSelectionChange = (rows) => {
  checkedRows.value = rows
}

/** 双击：只选这一张填入当前图片位（多图位时也不带上已勾选的） */
const handleSelectionDblclick = (row) => {
  currentRow.value = row
  submitCurrentRow()
}

/** 提交：多图位且勾选了图片时按勾选顺序整体回传，否则按当前行选一张 */
const submitSelect = () => {
  if (props.multiple && checkedRows.value.length > 0) {
    emit(
      'select-multiple',
      checkedRows.value.map((row) => row.url)
    )
    closeDialog()
    return
  }
  submitCurrentRow()
}

/** 选当前行这一张，填入当前图片位 */
const submitCurrentRow = () => {
  if (!currentRow.value) {
    message.warning('请选择图片')
    return
  }
  imgUrl.value = currentRow.value.url
  emitValue(currentRow.value.url)
  closeDialog()
}

/** 输入过程中：去掉首尾空格（同原来的 v-model.trim），只更新表单值，不触发 change（组件在提交时才刷新） */
const inputUrl = (val: string) => {
  imgUrl.value = (val || '').trim()
  emit('update:value', imgUrl.value)
}

const changeInput = (val) => {
  imgUrl.value = (val || '').trim()
  emitValue(imgUrl.value)
}

/** 弹窗关闭之前需要执行的逻辑 */
const closeDialog = () => {
  records.value = []
  total.value = 0
  isShow.value = false
  currentRow.value = null
  checkedRows.value = []
}
</script>

<style lang="scss">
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
}
</style>
