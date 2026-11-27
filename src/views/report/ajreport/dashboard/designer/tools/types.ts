// 组件配置 schema 的类型：configure 下的组件定义与大屏根配置共用，只在设计器侧使用（工具栏、配置面板、加载时回填缺省值）。
// 字段按现有配置的真实形状收窄；require、relactiveDom 等拼写已写进保存的大屏数据，不能改。

/** 下拉、单选的选项；code 多数是字符串，少数是数字 */
export interface WidgetSelectOption {
  code: string | number
  name: string
}

/** 配置项的值：基本类型，或颜色表、表格列、演示数据等「字段 -> 字符串 / 数字」的对象数组 */
export type WidgetOptionValue = string | number | boolean | null | Record<string, string | number>[]

/** 配置面板的一项，按 type 渲染对应控件 */
export interface WidgetOptionItem {
  type: string
  label: string
  name: string
  required?: boolean
  /** 拼写固定（已保存的数据），与 required 二选一 */
  require?: boolean
  /** widget-bar-stack-more-show 的 fontDataName 写成了数字 0 */
  placeholder?: string | number
  /** widget-image 的背景颜色没有缺省值；widget-scale-vertical 的动态数据缺省为 null */
  value?: WidgetOptionValue
  /** widget-gauge 的起止角度写成了空串 */
  selectOptions?: WidgetSelectOption[] | ''
  // 以下只出现在 data 区：数据来源切换、动态数据集
  selectValue?: boolean
  /** 拼写固定：按哪个配置项的值显示 */
  relactiveDom?: string
  relactiveDomValue?: string
  chartType?: string
  dictKey?: string
  /** 滑块（step、min、max、showStops）或数字框（min、max、precision 小数位数）的参数；大屏根配置的刷新间隔用数字框的 min、max */
  options?: { step?: number; min?: number; max?: number; showStops?: boolean; precision?: number }
}

/** setup 里的折叠分组 */
export interface WidgetOptionGroup {
  name: string
  list: WidgetOptionItem[]
}

/** 一个组件的工具栏与配置定义（configure 下每个文件导出一份） */
export interface WidgetTool {
  /** 与渲染注册表和保存数据里的 type 对应 */
  code: string
  /** 工具栏分组 */
  type: string
  tabName: string
  label: string
  icon: string
  options: {
    /** 配置项与折叠分组可以交替出现 */
    setup: (WidgetOptionItem | WidgetOptionGroup[])[]
    /** widget-input 没有 data 区 */
    data?: WidgetOptionItem[]
    position: WidgetOptionItem[]
    /** widget-barchart、widget-scatter 保留的空数组 */
    methods?: unknown[]
  }
  /** 工具栏分组时写入的空串 */
  widgetId?: string
}

/** 大屏根配置：没有工具栏分组 */
export interface ScreenConfig {
  code: string
  type: string
  label: string
  icon: string
  options: {
    setup: WidgetOptionItem[]
    data: WidgetOptionItem[]
    position: WidgetOptionItem[]
  }
}
