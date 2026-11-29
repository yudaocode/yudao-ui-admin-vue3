/*
 * @Descripttion: 表格json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:16:10
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:18:28
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetTable = {
  code: 'widget-table',
  type: 'text',
  tabName: '文本栏',
  label: '表格',
  icon: 'iconbiaoge',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '表格',
      },
      [
        {
          name: '表格设置',
          list: [
              {
                type: 'el-switch',
                label: '显示导出按钮',
                name: 'showExportButton',
                required: false,
                placeholder: '',
                value: false
              },
            {
              type: 'el-input-number',
              label: '显示行数',
              name: 'vis',
              required: false,
              placeholder: '',
              value: '5'
            },
            {
              // 打开后不用上面的显示行数：按组件高度减去表头、分页条能完整放下的行数显示，拖动改高度时随之变化。
              // 例外：开启分页且不开启滚动（手动翻页）时不生效，仍按「每页行数」显示当前页全部行，超出高度时在表格区内上下滚动
              type: 'el-switch',
              label: '行数随高度',
              name: 'visFitHeight',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '行高',
              name: 'rowHeight',
              required: false,
              placeholder: '',
              value: '50'
            },
            {
              type: 'vue-color',
              label: '背景色',
              name: 'tableBgColor',
              require: false,
              placeholder: '',
              value: '',
            },
            {
              type: 'el-switch',
              label: '边框线',
              name: 'isLine',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '边框宽度',
              name: 'borderWidth',
              required: false,
              placeholder: '',
              value: 1
            },
            {
              type: 'vue-color',
              label: '边框颜色',
              name: 'borderColor',
              required: false,
              placeholder: '',
              value: '#fff'
            },
          ]
        },
        {
          name: '表头设置',
          list: [
            {
              type: 'el-switch',
              label: '表头显隐',
              name: 'isHeader',
              required: false,
              placeholder: '',
              value: true,
            },
            {
              type: 'el-select',
              label: '文字位置',
              name: 'textAlignHeader',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'center', name: '居中' },
                { code: 'left', name: '左对齐' },
                { code: 'right', name: '右对齐' },
              ],
              value: 'center'
            },
            {
              type: 'el-input-number',
              label: '文字字号',
              name: 'fontSizeHeader',
              required: false,
              placeholder: '',
              value: '16'
            },
            {
              type: 'vue-color',
              label: '文字颜色',
              name: 'headColor',
              require: false,
              placeholder: '',
              value: '#fff',
            },
            {
              type: 'el-select',
              label: '字体粗细',
              name: 'headTextFontWeight',
              required: false,
              placeholder: '',
              selectOptions: [
                {code: 'normal', name: '正常'},
                {code: 'bold', name: '粗体'},
                {code: 'bolder', name: '特粗体'},
                {code: 'lighter', name: '细体'}
              ],
              value: 'normal'
            },
            {
              type: 'el-select',
              label: '字体风格',
              name: 'headTextFontStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                {code: 'normal', name: '正常'},
                {code: 'italic', name: 'italic斜体'},
                {code: 'oblique', name: 'oblique斜体'},
              ],
              value: 'normal'
            },
            {
              type: 'el-select',
              label: '字体系列',
              name: 'headTextFontFamily',
              required: false,
              placeholder: '',
              selectOptions: [
                {code: 'sans-serif', name: 'sans-serif'},
                {code: 'serif', name: 'serif'},
                {code: 'Arial', name: 'Arial'},
                {code: 'Courier New', name: 'Courier New'},
              ],
              value: 'sans-serif'
            },
            {
              type: 'vue-color',
              label: '背景色',
              name: 'headBackColor',
              require: false,
              placeholder: '',
              value: '#0a73ff',
            },
          ],
        },
        {
          name: '表体设置',
          list: [
            {
              type: 'el-select',
              label: '文字位置',
              name: 'textAlignBody',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'center', name: '居中' },
                { code: 'left', name: '左对齐' },
                { code: 'right', name: '右对齐' },
              ],
              value: 'center'
            },
            {
              // 文本超出单元格时：关闭为单行显示省略号，开启为在行高内折行；都不超出单元格，悬浮显示全文
              type: 'el-switch',
              label: '文字换行',
              name: 'bodyTextWrap',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '文字字号',
              name: 'fontSizeBody',
              required: false,
              placeholder: '',
              value: '16'
            },
            {
              type: 'vue-color',
              label: '文字颜色',
              name: 'bodyColor',
              required: false,
              placeholder: '',
              value: '#fff',
            },
            {
              type: 'el-select',
              label: '字体粗细',
              name: 'bodyTextFontWeight',
              required: false,
              placeholder: '',
              selectOptions: [
                {code: 'normal', name: '正常'},
                {code: 'bold', name: '粗体'},
                {code: 'bolder', name: '特粗体'},
                {code: 'lighter', name: '细体'}
              ],
              value: 'normal'
            },
            {
              type: 'el-select',
              label: '字体风格',
              name: 'bodyTextFontStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                {code: 'normal', name: '正常'},
                {code: 'italic', name: 'italic斜体'},
                {code: 'oblique', name: 'oblique斜体'},
              ],
              value: 'normal'
            },
            {
              type: 'el-select',
              label: '字体系列',
              name: 'bodyTextFontFamily',
              required: false,
              placeholder: '',
              selectOptions: [
                {code: 'sans-serif', name: 'sans-serif'},
                {code: 'serif', name: 'serif'},
                {code: 'Arial', name: 'Arial'},
                {code: 'Courier New', name: 'Courier New'},
              ],
              value: 'sans-serif'
            },
            {
              type: 'vue-color',
              label: '奇行颜色',
              name: 'oldColor',
              require: false,
              placeholder: '',
              value: '#0a2732',
            },
            {
              type: 'vue-color',
              label: '偶行颜色',
              name: 'eventColor',
              required: false,
              placeholder: '',
              value: '#003b51'
            }
          ],
        },
        {
          name: '动画设置',
          list: [
            {
              type: 'el-switch',
              label: '开启滚动',
              name: 'isRoll',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-select',
              label: '动画效果',
              name: 'effect',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'top', name: '上滚动' },
                { code: 'topLoop', name: '上循环滚动' },
                { code: 'bottom', name: '下滚动' },
                { code: 'bottomLoop', name: '下循环滚动' },
                // 逐帧连续上移、首尾无缝衔接，速度见「平滑速度」；不用滚动间隔、动效时间、滚动个数
                { code: 'smooth', name: '连续平滑滚动' },
              ],
              value: 'topLoop'
            },
            {
              type: 'el-input-number',
              label: '平滑速度(像素/秒)',
              name: 'smoothSpeed',
              required: false,
              placeholder: '',
              value: 30
            },
            {
              // 关闭后鼠标悬停时照常滚动（旧大屏没有该项按开启，同原来）；标签页切到后台时总是暂停
              type: 'el-switch',
              label: '悬停暂停',
              name: 'rollPauseOnHover',
              required: false,
              placeholder: '',
              value: true
            },
            {
              // 仅连续平滑滚动：行数不足一屏时按行循环补足一屏后照常滚动；关闭（默认、旧大屏）时同原来不滚动
              type: 'el-switch',
              label: '不足一屏也滚动',
              name: 'rollFillShort',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '滚动间隔(毫秒)',
              name: 'interTime',
              required: false,
              placeholder: '',
              value: 2500
            },
            {
              type: 'el-input-number',
              label: '动效时间(毫秒)',
              name: 'delayTime',
              required: false,
              placeholder: '',
              value: 500
            },
            {
              type: 'el-input-number',
              label: '滚动个数',
              name: 'scroll',
              required: false,
              placeholder: '',
              value: 1
            },
            {
              // 自动滚动滚完一轮时：不处理（默认，旧大屏没有该项同此）；
              // 滚完再刷新：定时刷新取回的新数据等这一轮滚完再换上，不把滚动打回第一行；
              // 滚完翻页：开启分页时滚完当前页翻到下一页，最后一页之后回到第一页
              type: 'el-select',
              label: '滚到底时',
              name: 'rollEndAction',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'none', name: '不处理' },
                { code: 'refresh', name: '滚完再刷新' },
                { code: 'nextPage', name: '滚完翻页' },
              ],
              value: 'none'
            },
          ]
        },
        {
          // 两个字段都填了才按树形显示（旧大屏没有这两项按平铺显示）：首列按层级缩进，可展开、折叠，默认按默认展开层级。
          // 父节点为空或 0 时为根；缺父、环、重复编号不丢行。静态数据分页时按根分页；动态数据分页时不按树形显示
          name: '树形设置',
          list: [
            {
              type: 'el-input-text',
              label: '节点编号字段',
              name: 'treeIdKey',
              required: false,
              placeholder: '如 id',
              value: ''
            },
            {
              type: 'el-input-text',
              label: '父节点字段',
              name: 'treeParentKey',
              required: false,
              placeholder: '如 parentId',
              value: ''
            },
            {
              type: 'el-input-number',
              label: '每层缩进(像素)',
              name: 'treeIndent',
              required: false,
              placeholder: '',
              value: 16,
              options: { min: 0, precision: 0 }
            },
            {
              // 0 只显示根，1 显示到第二层，以此类推；-1（旧大屏没有该项也按 -1）全部展开
              type: 'el-input-number',
              label: '默认展开层级',
              name: 'treeExpandDepth',
              required: false,
              placeholder: '',
              value: -1,
              options: { min: -1, precision: 0 }
            },
          ]
        },
        {
          // 默认关闭（旧大屏没有该项也按关闭），仍是原来一次显示全部、按动画设置滚动。
          // 开启后表格下方显示分页：静态数据在前端分页；动态数据按页向后端取数，总条数以后端为准。
          // 当前页的行仍按动画设置滚动；换数据、联动、筛选回到第一页，定时刷新保持当前页
          name: '分页设置',
          list: [
            {
              type: 'el-switch',
              label: '开启分页',
              name: 'pageEnabled',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '每页行数',
              name: 'pageSize',
              required: false,
              placeholder: '',
              value: 10,
              // 至少 1 行、整数；上限由后端 yudao.report.ajreport.sql.max-rows 校验，超出时取数报错
              options: { min: 1, precision: 0 }
            },
          ]
        }
      ],
      {
        type: 'dynamic-add-table',
        label: '',
        name: 'dynamicAddTable',
        required: false,
        placeholder: '',
        value: [
          { name: '日期', key: 'date', width: '50%' },
          { name: '姓名', key: 'name', width: '50%' },
          {name: '地址', key: 'address', width: '200%',}
        ]
      }
    ],
    data: [
      {
        type: 'el-radio-group',
        label: '数据类型',
        name: 'dataType',
        require: false,
        placeholder: '',
        selectValue: true,
        selectOptions: [
          {
            code: 'staticData',
            name: '静态数据',
          },
          {
            code: 'dynamicData',
            name: '动态数据',
          },
        ],
        value: 'staticData',
      },
      {
        type: 'el-input-number',
        label: '刷新时间(毫秒)',
        name: 'refreshTime',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        value: 30000
      },
      {
        type: 'el-button',
        label: '静态数据',
        name: 'staticData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'staticData',
        value: [
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀区金沙江路 1518 弄0001' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀区金沙江路 1518 弄0002' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀区金沙江路 1518 弄0003' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀区金沙江路 1518 弄0004' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀区金沙江路 1518 弄0005' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀区金沙江路 1518 弄0006' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀区金沙江路 1518 弄0007' },
        ],
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        chartType: 'widget-table',
        dictKey: 'TEXT_PROPERTIES',
        value: '',
      },
    ],
    position: [
      {
        type: 'el-input-number',
        label: '左边距',
        name: 'left',
        required: false,
        placeholder: '',
        value: 0,
      },
      {
        type: 'el-input-number',
        label: '上边距',
        name: 'top',
        required: false,
        placeholder: '',
        value: 0,
      },
      {
        type: 'el-input-number',
        label: '宽度',
        name: 'width',
        required: false,
        placeholder: '该容器在1920px大屏中的宽度',
        value: 600,
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '该容器在1080px大屏中的高度',
        value: 300,
      },
    ]
  }
} satisfies WidgetTool
