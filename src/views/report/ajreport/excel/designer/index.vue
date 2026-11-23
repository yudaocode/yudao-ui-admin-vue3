<!--
 * @Author: lide1202@hotmail.com
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   lide1202@hotmail.com
 * @Last Modified time: 2021-3-13 11:04:24
 *
 * Excel 报表设计器（移植自 AJ-Report excelreport/designer）。
 * Luckysheet 运行在 LuckysheetFrame 的同源 iframe 里，本页面只通过它暴露的方法操作表格。
 !-->
<template>
  <div class="aj-excel-designer">
    <el-result
      v-if="!hasDesignPermission"
      class="aj-excel-designer__no-permission"
      icon="warning"
      title="无权限"
      sub-title="您没有 Excel 报表的设计权限（report:aj-excel:design），请联系管理员"
    />
    <template v-else>
      <div class="layout-left">
        <div class="add-collection">
          数据集管理
          <el-button link @click="queryAllDataSet()">
            <Icon icon="ep:circle-plus" />
          </el-button>
        </div>
        <div>
          <el-collapse v-model="activeNames" @change="handleChange">
            <el-collapse-item
              v-for="item in dataSet"
              :key="item.code"
              :title="item.name"
              :name="item.code"
            >
              <el-popconfirm :title="'确定删除' + item.name + '吗？'" @confirm="del(item)">
                <template #reference>
                  <el-button link class="delect-all">
                    <Icon icon="ep:close" />
                  </el-button>
                </template>
              </el-popconfirm>
              <AjFieldDraggable
                v-model="item.sampleFields"
                :sort="false"
                group="people"
                :item-key="fieldKey"
                style="margin-left: 10px"
                @start="onStart(item.code, $event)"
                @end="onEnd"
              >
                <template #item="{ element }">
                  <div class="field-container">
                    <div class="aRow">
                      <span>{{ element }}</span>
                    </div>
                  </div>
                </template>
              </AjFieldDraggable>
            </el-collapse-item>
          </el-collapse>
        </div>
      </div>

      <div class="layout-middle">
        <div class="push_btn">
          <el-tooltip effect="dark" content="返回" placement="bottom-start">
            <el-button link @click="goBack()">
              <Icon icon="ep:back" />
            </el-button>
          </el-tooltip>
          <el-tooltip effect="dark" content="预览" placement="bottom-start">
            <el-button link @click="preview()">
              <Icon icon="ep:view" />
            </el-button>
          </el-tooltip>
          <el-tooltip effect="dark" content="保存" placement="bottom-start">
            <el-button link :loading="saving" @click="save()">
              <Icon icon="ep:document-checked" />
            </el-button>
          </el-tooltip>
          <el-tooltip effect="dark" content="导入xlsx" placement="bottom-start">
            <el-button link @click="$refs.fileInput.click()">
              <Icon icon="ep:upload" />
            </el-button>
          </el-tooltip>
          <input
            ref="fileInput"
            class="push_btn__file"
            type="file"
            accept=".xlsx"
            @change="uploadExcel"
          />
        </div>
        <div class="layout-middle__sheet">
          <LuckysheetFrame ref="frame" />
        </div>
      </div>

      <div class="layout-right">
        <el-tabs v-model="activeName" @tab-click="handleClick">
          <el-tab-pane label="基础配置" name="first">
            <el-form ref="rightFormRef" :model="rightForm" label-width="70px">
              <el-form-item label="坐标">
                <el-input v-model="rightForm.coordinate" />
              </el-form-item>
              <el-form-item label="值">
                <el-input v-model="rightForm.value" />
              </el-form-item>
              <el-form-item v-if="rightForm.autoIsShow" label="自动扩展">
                <el-col :span="12">
                  <el-switch v-model="rightForm.auto" @change="autoChangeFunc($event)" />
                </el-col>
                <el-col :span="12">
                  <el-tooltip
                    effect="dark"
                    content="只针对静态数据的单元格，具体参考文档"
                    placement="top"
                  >
                    <Icon icon="ep:question-filled" />
                  </el-tooltip>
                </el-col>
              </el-form-item>
            </el-form>
          </el-tab-pane>
        </el-tabs>
      </div>

      <el-dialog v-model="outerVisible" title="数据集管理">
        <el-table
          ref="multipleTable"
          :data="dataSetData"
          tooltip-effect="dark"
          style="width: 100%"
          max-height="60vh"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="55" />
          <el-table-column label="数据集名称" width="120" prop="name" />
          <el-table-column prop="description" label="数据集描述" width="180" />
          <el-table-column prop="code" label="数据集编码" show-overflow-tooltip />
        </el-table>

        <template #footer>
          <div class="dialog-footer">
            <el-button @click="outerVisible = false">取 消</el-button>
            <el-button type="primary" @click="checkDataSet()">确定 </el-button>
          </div>
        </template>
      </el-dialog>
    </template>
  </div>
</template>

<script>
// TODO @AI：代码风格优化下；
// TODO @芋艿：代码需要在评审下；
import draggable from 'vuedraggable'
import { ElMessage } from 'element-plus'
import { checkPermi } from '@/utils/permission'
import { getSimpleDataSetList, getDataSetByCode } from '@/api/report/ajreport/dataset'
import { getExcel, saveExcel } from '@/api/report/ajreport/excel'
import LuckysheetFrame from '../components/LuckysheetFrame.vue'

export default {
  name: 'AjExcelDesigner',
  components: {
    // 不能叫 draggable：unplugin-vue-components 会把它解析成宿主 src/components/Draggable，覆盖这里的局部注册
    AjFieldDraggable: draggable,
    LuckysheetFrame
  },
  data() {
    return {
      hasDesignPermission: checkPermi(['report:aj-excel:design']),
      activeName: 'first',
      activeNames: [],
      reportCode: '',
      sheetData: [],
      dataSetData: [],
      multipleSelection: [],
      saving: false,
      // 已保存内容的版本号：首次保存为空，保存时带回做乐观锁，保存成功后更新为返回的新版本号
      excelVersion: null,
      rightForm: {
        coordinate: '',
        value: '',
        r: '',
        c: '',
        auto: false,
        autoIsShow: false
      },
      dataSet: [],
      outerVisible: false,
      setCode: null,
      // 当前正在拖拽的字段占位符，如 #{数据集编码.字段}；拖拽结束后清空
      draggableFieldLabel: null
    }
  },
  created() {
    this.reportCode = this.$route.query.reportCode
  },
  async mounted() {
    if (!this.hasDesignPermission) return
    await this.loadDataSet()
    await this.design()
  },
  methods: {
    fieldKey(field) {
      return field
    },
    async uploadExcel(evt) {
      const input = evt.target
      const files = input.files
      if (files == null || files.length == 0) {
        ElMessage.error('没有文件被上传')
        return
      }
      const file = files[0]
      // 清空 input，同一个文件可以再次选择
      input.value = ''

      const name = file.name
      const suffixArr = name.split('.')
      const suffix = suffixArr[suffixArr.length - 1]
      if (suffix != 'xlsx') {
        ElMessage.error('现在只支持上传xlsx文件')
        return
      }
      try {
        const { exportJson } = await this.$refs.frame.transformExcelToLucky(file)
        if (exportJson.sheets == null || exportJson.sheets.length == 0) {
          ElMessage.error('读取 Excel 文件内容失败，目前不支持 xls 文件')
          return
        }
        await this.$refs.frame.destroy()
        await this.createSheet(exportJson)
      } catch (error) {
        // 如果抛出任何错误，则处理错误
        ElMessage.error(error && error.message ? error.message : String(error))
      }
    },
    handleChange() {},
    // 右侧信息配置tabs
    handleClick() {},
    goBack() {
      if (window.history.length > 1) {
        this.$router.back()
      } else {
        this.$router.push('/report/aj/excel')
      }
    },
    async design() {
      if (!this.reportCode) {
        ElMessage.error('缺少报表编码 reportCode')
        return
      }
      // 根据reportCode获取单条报表
      let data = null
      try {
        data = await getExcel(this.reportCode)
      } catch {
        // 请求失败时宿主已提示；不创建空表格，避免误保存覆盖
        return
      }
      this.excelVersion = data?.version ?? null
      if (data != null && data.content) {
        try {
          this.sheetData = JSON.parse(data.content)
        } catch {
          ElMessage.error('报表内容格式不正确，无法加载')
          return
        }
      } else {
        this.sheetData = [{}]
      }
      await this.createSheet()
      if (data != null && data.setCodes != null && data.setCodes !== '') {
        const dataSetList = data.setCodes.split('|')
        for (const code of dataSetList) {
          // 只加载仍然存在（启用）的数据集
          if (this.dataSetData.some((setData) => code === setData.code)) {
            await this.detail(code)
          }
        }
      }
    },
    //初始化表格
    async createSheet(exportJson) {
      //将vue对象传入
      const that = this
      const options = {
        title: '', // 设定表格名称
        lang: 'zh', // 设定表格语言
        plugins: ['chart'],
        hook: {
          // 字段从父页面拖进 iframe 里的单元格：Luckysheet 在 iframe 内自己的 #luckysheet-cell-main 上监听
          // dragover/drop，原生拖拽可以跨同源 iframe，所以仍由它触发 cellDragStop，不需要宿主重算落点
          cellDragStop: function (cell, postion) {
            if (!that.draggableFieldLabel) return
            that.$refs.frame.setCellValue(postion.r, postion.c, that.draggableFieldLabel)
          },
          cellMousedown: function (cell, postion) {
            //单元格点击事件
            that.rightForm.coordinate = postion.r + ',' + postion.c
            that.rightForm.r = postion.r
            that.rightForm.c = postion.c
            that.rightForm.value = cell == null ? '' : cell.v
            that.rightForm.autoIsShow = true
            //判断单元格是否是静态数据并且是合并单元格
            if (cell != null && (cell.v == undefined || String(cell.v).indexOf('#{') === -1)) {
              that.rightForm.autoIsShow = true
              if (cell.auto != null && cell.auto == '1') {
                that.rightForm.auto = true
              } else {
                that.rightForm.auto = false
              }
            } else {
              that.rightForm.auto = false
            }
          }
        }
      }
      options.data = this.sheetData.map((val) => {
        if (!val.name) {
          val.name = 'Sheet1'
        }
        return val
      })
      if (exportJson) {
        options.data = exportJson.sheets
        options.title = exportJson.info.name
      }
      try {
        await this.$refs.frame.create(options)
      } catch (error) {
        // 加载失败时 LuckysheetFrame 已在组件内给出提示
        console.error(error)
      }
    },
    onStart(setCode, evt) {
      this.setCode = setCode
      const dataset = this.dataSet.find((item) => item.code === setCode)
      // 列名称：优先按拖拽起点的下标取，取不到时退回元素文本
      let fieldLabel =
        dataset && dataset.sampleFields ? dataset.sampleFields[evt.oldIndex] : undefined
      if (fieldLabel == null) {
        fieldLabel = evt.item.innerText
      }
      this.draggableFieldLabel = '#{' + this.setCode + '.' + String(fieldLabel).trim() + '}'
    },
    onEnd() {
      // drop 先于 dragend，此时落点已处理完
      this.draggableFieldLabel = null
    },
    async loadDataSet() {
      try {
        this.dataSetData = (await getSimpleDataSetList()) || []
      } catch {
        this.dataSetData = []
      }
    },
    async save() {
      if (!this.reportCode) {
        ElMessage.error('缺少报表编码 reportCode')
        return
      }
      this.saving = true
      try {
        const jsonData = await this.$refs.frame.getAllSheets()
        for (let i = 0; i < jsonData.length; i++) {
          //清空data数据，以celldata数据为主
          jsonData[i]['data'] = []
        }

        const setCodeList = []
        const setParams = {}
        this.dataSet.forEach((code) => {
          setCodeList.push(code.code)
          if (code.dataSetParams != null && code.dataSetParams.length > 0) {
            const dataSetParam = {}
            code.dataSetParams.forEach((value) => {
              dataSetParam[value.name] = value.sampleValue
            })
            setParams[code.code] = dataSetParam
          }
        })

        // 版本号不一致（别人已保存，或报表已删除重建）时后端返回冲突提示，不覆盖；需刷新后再改
        this.excelVersion = await saveExcel({
          reportCode: this.reportCode,
          setCodes: setCodeList.join('|'),
          setParam: JSON.stringify(setParams),
          content: JSON.stringify(jsonData),
          version: this.excelVersion
        })
        ElMessage.success('保存成功')
      } catch (error) {
        // 接口错误宿主已提示；表格未就绪等本地错误在此提示
        if (error instanceof Error) ElMessage.error(error.message)
      } finally {
        this.saving = false
      }
    },
    preview() {
      const routeUrl = this.$router.resolve({
        path: '/report/aj/excel/viewer',
        query: { reportCode: this.reportCode }
      })
      window.open(routeUrl.href, '_blank')
    },
    queryAllDataSet() {
      this.outerVisible = true
    },
    handleSelectionChange(val) {
      this.multipleSelection = val
    },
    async checkDataSet() {
      this.outerVisible = false
      for (const value of this.multipleSelection) {
        await this.detail(value.code)
      }
    },
    // 按数据集编码取字段与参数（get-by-code 只披露设计器需要的最少字段）
    async detail(setCode) {
      let data
      try {
        data = await getDataSetByCode(setCode)
      } catch {
        return
      }
      if (!data) return
      let flag = true
      this.dataSet.forEach((value) => {
        if (value.code === data.code) {
          flag = false
        }
      })
      if (flag) {
        this.dataSet.push(data)
        this.activeNames = [...this.activeNames, data.code]
      }
    },
    del(val) {
      for (let i = 0; i < this.dataSet.length; i++) {
        if (this.dataSet[i].code === val.code) {
          this.dataSet.splice(i, 1)
        }
      }
    },
    autoChangeFunc(auto) {
      if (auto) {
        this.$refs.frame.setCellValue(this.rightForm.r, this.rightForm.c, { auto: '1' })
      } else {
        this.$refs.frame.setCellValue(this.rightForm.r, this.rightForm.c, { auto: '0' })
      }
    }
  }
}
// TODO @AI：unocss 优化下；
</script>

<style scoped lang="scss">
.aj-excel-designer {
  display: flex;
  width: 100%;
  height: 100vh;
  padding: 0;
  margin: 0;
  overflow: hidden;
  background: #fff;
  border: 1px solid #d7dde4;
  box-sizing: border-box;

  &__no-permission {
    width: 100%;
  }
}

.push_btn {
  position: absolute;
  top: 5px;
  left: 3px;
  z-index: 100;
  display: flex;
  align-items: center;

  :deep(.el-button) {
    padding: 0 6px;
    font-size: 18px;
    color: #000;
  }

  &__file {
    display: none;
  }
}

.delect-all {
  position: absolute;
  top: 10px;
  right: 30px;
  color: #333;
}

.add-collection {
  line-height: 30px;

  .el-button {
    margin-left: 20px;
    font-size: 16px !important;
    vertical-align: middle;
  }
}

.layout-left,
.layout-right {
  flex: 0 0 230px;
  width: 230px;
  padding: 20px;
  overflow-y: auto;
  font-size: 14px;
  background: #fff;
  border-color: #e8eaec;
  border-radius: 4px;
  box-sizing: border-box;
}

.layout-left {
  border-right: 1px solid #e8eaec;

  :deep(.el-collapse) {
    position: relative;
    border-top: 0 solid #e6ebf5;
    border-bottom: 0 solid #e6ebf5;
  }

  :deep(.el-collapse-item__header) {
    border-bottom: 0 solid #e6ebf5 !important;
  }

  .field-container {
    position: relative;
    display: block;
    width: 100%;
    margin: 0;
    line-height: 30px;
    cursor: pointer;

    .aRow {
      padding: 0 10px;

      &:hover {
        background: #f7fafd;
      }
    }
  }
}

.layout-middle {
  position: relative;
  min-width: 0;
  padding: 0;
  margin: 0;
  flex: 1 1 auto;

  &__sheet {
    position: absolute;
    inset: 45px 0 0;
  }
}

.layout-right {
  border-left: 1px solid #dcdee2;
}
</style>
