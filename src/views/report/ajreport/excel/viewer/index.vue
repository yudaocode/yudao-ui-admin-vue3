<!--
 * @Descripttion:
 * @Author: qianlishi
 * @Date: 2021-3-19 10:23:24
 * @Last Modified by:   Raod
 * @Last Modified time: 2022-1-26 11:04:24
 *
 * Excel 报表查看器（移植自 AJ-Report excelreport/viewer），也供匿名分享页复用：
 * 传入 shareToken 时不做权限检查，请求改走 /report/aj/share-access/excel-*，带 Aj-Share-Token，
 * 且不带登录令牌、401 不跳登录页。
 !-->
<template>
  <div class="aj-excel-viewer">
    <el-result
      v-if="!hasViewPermission"
      class="aj-excel-viewer__no-permission"
      icon="warning"
      title="无权限"
      sub-title="您没有查看该 Excel 报表的权限（report:aj-excel:query），请联系管理员"
    />
    <template v-else>
      <div class="aj-excel-viewer__header">
        <el-button
          v-if="canExport"
          link
          :loading="exporting"
          @click="download('gaea_template_excel')"
        >
          <Icon icon="ep:download" class="mr-4px" />导出excel
        </el-button>
        <el-button
          v-if="canExport"
          link
          :loading="exporting"
          @click="download('gaea_template_pdf')"
        >
          <Icon icon="ep:document" class="mr-4px" />导出pdf
        </el-button>
      </div>
      <div class="aj-excel-viewer__body" :class="{ collapsed: collapsed }">
        <div class="layout-toggle" @click="toggleSidebar">
          <Icon :icon="collapsed ? 'ep:d-arrow-right' : 'ep:d-arrow-left'" />
        </div>
        <div class="layout-right">
          <div class="block">
            <el-form>
              <h2>表格查询</h2>
              <div v-for="(item, num) in tableData2" :key="num + 'excel'">
                <h4>{{ item.name }}</h4>
                <div v-for="(son, y) in item.children" :key="y + 'excel2'" class="search_input">
                  <label>{{ son.name }}：</label>
                  <el-input v-model="son.value" />
                </div>
              </div>
              <el-button style="width: 100%" @click="searchPreview">查询</el-button>
            </el-form>
          </div>
        </div>
        <div class="layout-middle">
          <LuckysheetFrame ref="frame" />
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import { ElMessage } from 'element-plus'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import {
  exportExcel,
  exportExcelByShare,
  previewExcel,
  previewExcelByShare
} from '@/api/report/ajreport/excel'
// TODO @AI：代码风格优化下；
// TODO @芋艿：代码需要在评审下；
import LuckysheetFrame from '../components/LuckysheetFrame.vue'

export default {
  name: 'AjExcelViewer',
  components: { LuckysheetFrame },
  props: {
    // 匿名分享令牌；传入后走匿名接口并跳过权限检查
    shareToken: {
      type: String,
      default: ''
    },
    // 报表编码；不传时取路由参数 reportCode（分享场景由令牌决定报表，可不传）
    reportCode: {
      type: String,
      default: ''
    },
    // 导出文件名（不含扩展名）；分享场景没有报表编码时使用报表名称
    fileName: {
      type: String,
      default: ''
    },
    // 访问令牌被服务端判为失效（例如分享被延期后旧令牌作废）时，换取新令牌的方法；换不到会抛错
    refreshToken: {
      type: Function,
      default: null
    }
  },
  data() {
    return {
      sheetData: [],
      tableData2: [],
      collapsed: true, // 默认收起侧边栏
      exporting: false,
      // 最近一次预览返回的查询参数 { 数据集编码: { 参数名: 值 } }，导出时使用
      setParamObject: {},
      // 点击“查询”时提交的查询参数（JSON 字符串），首次预览为空，由后端按保存的默认值取数
      setParamText: ''
    }
  },
  computed: {
    currentReportCode() {
      return this.reportCode || this.$route.query.reportCode || ''
    },
    // 分享场景由令牌决定报表，没有 reportCode，也要显示导出按钮
    canExport() {
      return !!this.shareToken || !!this.currentReportCode
    },
    hasViewPermission() {
      if (this.shareToken) return true
      return checkPermi(['report:aj-excel:query', 'report:aj-excel:design'])
    }
  },
  mounted() {
    if (this.hasViewPermission) {
      this.preview()
    }
  },
  methods: {
    // 匿名请求：提示「链接已失效」时先换一次新令牌再重试一次（延期会让旧令牌作废）；换不到则由分享页切到失效状态
    async withShareToken(request) {
      try {
        return await request(this.shareToken)
      } catch (error) {
        if (!this.refreshToken || !/失效/.test(error?.message || '')) throw error
        const token = await this.refreshToken()
        return await request(token)
      }
    },
    // 切换侧边栏显示/隐藏
    toggleSidebar() {
      this.collapsed = !this.collapsed
      // 在状态变化后重新调整表格大小
      setTimeout(() => {
        if (this.$refs.frame) {
          this.$refs.frame.resize().catch(() => {})
        }
      }, 300)
    },
    async searchPreview() {
      const arr = this.toObject(this.tableData2)
      this.setParamText = JSON.stringify(arr)
      //每次都重新加载需要改成刷新
      this.preview()
    },
    async preview() {
      // 分享场景请求体只带查询参数；报表由令牌决定
      let data
      try {
        if (this.shareToken) {
          data = await this.withShareToken((token) =>
            previewExcelByShare(token, { setParam: this.setParamText })
          )
        } else {
          data = await previewExcel({
            reportCode: this.currentReportCode,
            setParam: this.setParamText
          })
        }
      } catch (error) {
        // 管理端接口错误宿主已提示；匿名接口的错误在这里提示
        if (this.shareToken && error instanceof Error) ElMessage.error(error.message)
        return
      }
      if (!data) return
      // 渲染查询表单
      this.setParamObject = data.setParam ? JSON.parse(data.setParam) : {}
      const extendArray = []
      const extendObj = this.setParamObject
      for (const i in extendObj) {
        const children = []
        for (const y in extendObj[i]) {
          children.push({ name: y, value: extendObj[i][y] })
        }
        extendArray.push({ name: i, children: children })
      }
      this.tableData2 = extendArray

      this.sheetData = data.content ? JSON.parse(data.content) : [{}]
      await this.createSheet()
    },
    async download(val) {
      let extend = '.xlsx'
      const result = {}
      if (this.currentReportCode) {
        result['reportCode'] = this.currentReportCode
      }
      result['setParam'] = JSON.stringify(this.setParamObject)
      if (val != '') {
        result['exportType'] = val
        if (val === 'gaea_template_pdf') {
          extend = '.pdf'
        }
      }
      this.exporting = true
      try {
        await this.getCellStyleData(result)
        const fileName = (this.currentReportCode || this.fileName || 'report') + extend
        const blob = this.shareToken
          ? await this.withShareToken((token) => exportExcelByShare(token, result))
          : await exportExcel(result)
        if (val === 'gaea_template_pdf') {
          download.pdf(blob, fileName)
        } else {
          download.excel(blob, fileName)
        }
      } catch (error) {
        // 管理端接口错误宿主已提示；匿名接口与本地错误在这里提示
        if (error instanceof Error) ElMessage.error(error.message)
      } finally {
        this.exporting = false
      }
    },
    // 表单封装json
    toObject(val) {
      const objfirst = {}
      const objSecond = {}
      val.forEach((el) => {
        el.name ? (objfirst[el.name] = el.children) : ''
      })
      for (const key in objfirst) {
        const newObj = {}
        objfirst[key].map((ev) => {
          Object.assign(newObj, { [ev.name]: ev.value })
        })
        objSecond[key] = newObj
      }
      return objSecond
    },
    //初始化表格（只读：不显示工具栏、信息栏、公式栏，不可编辑）
    async createSheet() {
      const options = {
        title: '', // 设定表格名称
        lang: 'zh', // 设定表格语言
        plugins: ['chart'],
        showtoolbar: false,
        showinfobar: false,
        sheetFormulaBar: false,
        allowEdit: false,
        enableAddRow: false,
        enableAddBackTop: false,
        data: this.sheetData
      }
      try {
        // 重新查询时先销毁旧表格再创建
        await this.$refs.frame.destroy()
        await this.$refs.frame.create(options)
      } catch (error) {
        // 加载失败时 LuckysheetFrame 已在组件内给出提示
        console.error(error)
      }
    },
    async getCellStyleData(result) {
      const sheetData = await this.$refs.frame.getluckysheetfile() // 获取整个表格的数据
      const rowDatas = {}

      for (const sheetIndex in sheetData) {
        const sheet = sheetData[sheetIndex]
        if (sheet && sheet.data) {
          for (const rowIndex in sheet.data) {
            rowDatas[rowIndex] = sheet.data[rowIndex]
          }
        }
      }
      result['rowDatas'] = JSON.stringify(rowDatas)
    }
  }
}
// TODO @AI：unocss 优化下；
</script>

<style scoped lang="scss">
.aj-excel-viewer {
  display: flex;
  width: 100%;
  height: 100vh;
  padding: 0;
  margin: 0;
  overflow: hidden;
  background: #fff;
  flex-direction: column;

  &__no-permission {
    width: 100%;
  }

  &__header {
    display: flex;
    flex: 0 0 36px;
    align-items: center;
    padding: 0 12px;
    border-bottom: 1px solid #e8eaec;

    :deep(.el-button) {
      margin-right: 16px;
      color: #444;
    }
  }

  &__body {
    position: relative;
    display: flex;
    flex: 1 1 auto;
    min-height: 0;
  }
}

.block {
  position: relative;
  width: 100%;
  background: #fff;

  h2 {
    font-size: 14px;
    line-height: 30px;
  }

  h4 {
    font-size: 12px;
  }

  .search_input {
    margin-bottom: 10px;
    font-size: 12px;

    label {
      line-height: 20px;
    }
  }
}

.layout-toggle {
  position: absolute;
  top: 20px;
  left: 200px;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 60px;
  color: #909399;
  cursor: pointer;
  background-color: #fff;
  border: 1px solid #e8eaec;
  border-left: none;
  border-top-right-radius: 4px;
  border-bottom-right-radius: 4px;
  transform: translateY(-50%);
  transition: all 0.2s ease-in-out;

  &:hover {
    color: #409eff;
    background-color: #f5f7fa;
  }
}

.layout-right {
  width: 200px;
  padding: 20px;
  overflow-y: auto;
  font-size: 14px;
  background: #fff;
  border-left: 1px solid #dcdee2;
  border-color: #e8eaec;
  border-radius: 4px;
  box-shadow: 2px 0 8px rgb(0 0 0 / 10%);
  box-sizing: border-box;
  transition: all 0.2s ease-in-out;
  flex: 0 0 200px;
}

.layout-middle {
  position: relative;
  min-width: 0;
  padding: 0;
  margin: 0;
  flex: 1 1 auto;
}

.aj-excel-viewer__body.collapsed {
  .layout-toggle {
    left: 0;
  }

  .layout-right {
    flex-basis: 0;
    width: 0;
    padding: 0;
    overflow: hidden;
    border: 0;
    box-shadow: none;
  }
}
</style>
