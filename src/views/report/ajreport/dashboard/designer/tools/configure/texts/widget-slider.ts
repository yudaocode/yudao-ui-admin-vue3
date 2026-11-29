/*
 * @Descripttion: 轮播图
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:08:53
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:18:15
 *
 * 迁移说明：源里这个组件被注释掉（半成品）：图片写死两张外链、轮播方向/选择器/轮播时间没有选项也没有接到组件上。
 * 这里按源组件的外观和意图补齐：
 *  - 图片列表：6 个图片槽位（image1~image6，可填地址，也可用「文件上传」走宿主文件服务），
 *    默认前两个槽位是随前端发布的本地图片，不依赖外链；全部清空时组件回退到这两张本地默认图
 *  - 轮播方向（tabDirection）、选择器（tabSelector）、轮播时间（tabTime，毫秒）都有 selectOptions 和默认值，并在组件里生效
 */

// 图片槽位个数、本地默认图片、默认轮播时间是渲染组件也要用的常量，放在 components/widgets/texts/sliderDefaults.ts，
// 这样预览和分享页不加载组件配置
import {
  SLIDER_IMAGE_COUNT,
  SLIDER_DEFAULT_IMAGES,
  SLIDER_DEFAULT_INTERVAL
} from '@/views/report/ajreport/dashboard/components/widgets/texts/sliderDefaults'
import type { WidgetOptionItem, WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

const imageSlots: WidgetOptionItem[] = []
for (let i = 1; i <= SLIDER_IMAGE_COUNT; i++) {
  imageSlots.push({
    type: 'image-select',
    label: `图片${i}`,
    name: `image${i}`,
    required: false,
    placeholder: '',
    value: SLIDER_DEFAULT_IMAGES[i - 1] || '',
  })
}

export const widgetSliders = {
  code: 'widget-slider',
  type: 'text',
  tabName: '文本栏',
  label: '轮播图片',
  icon: 'icontupian1',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '轮播图片',
      },
      {
        type: 'el-switch',
        label: '隐藏图层',
        name: 'hideLayer',
        required: false,
        placeholder: '',
        value: false,
      },
      {
        type: 'el-select',
        label: '轮播方向',
        name: 'tabDirection',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'horizontal', name: '水平（左右）' },
          { code: 'vertical', name: '垂直（上下）' },
        ],
        value: 'horizontal',
      },
      {
        type: 'el-select',
        label: '选择器',
        name: 'tabSelector',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'number', name: '数字' },
          { code: 'dot', name: '圆点' },
          { code: 'none', name: '不显示' },
        ],
        value: 'number',
      },
      {
        type: 'el-input-number',
        label: '轮播时间(毫秒)',
        name: 'tabTime',
        required: false,
        placeholder: '',
        value: SLIDER_DEFAULT_INTERVAL,
      },
      ...imageSlots,
    ],
    // 数据：静态数据用上面的图片槽位；动态数据每行一张，取映射字段的图片地址（规则同图片组件，见 imageUrl.ts），
    // 没有可用地址时回退到图片槽位。旧大屏没有数据配置，按静态数据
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
        value: 600000
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        chartType: 'widget-text',
        dictKey: 'TEXT_PROPERTIES',
        value: '',
      },
    ],
    // 坐标
    position: [
      {
        type: 'el-input-number',
        label: '左边距',
        name: 'left',
        required: true,
        placeholder: '',
        value: 0,
      },
      {
        type: 'el-input-number',
        label: '上边距',
        name: 'top',
        required: true,
        placeholder: '',
        value: 0,
      },
      {
        type: 'el-input-number',
        label: '宽度',
        name: 'width',
        required: true,
        placeholder: '该容器在1920px大屏中的宽度',
        value: 450,
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: true,
        placeholder: '该容器在1080px大屏中的高度',
        value: 230,
      },
    ],
  },
} satisfies WidgetTool
