/*
 * @Descripttion: 视频json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:10:22
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:19:06
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetVideo = {
  code: 'widget-video',
  type: 'text',
  tabName: '文本栏',
  label: '视频',
  icon: 'iconshipin',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: 'video',
      },
      {
        type: 'el-input-text',
        label: '地址',
        name: 'videoAdress',
        required: false,
        // .m3u8 按 HLS 直播流播放（见 hlsPlayer.ts）；RTSP 需先由流媒体服务转成 HLS 等浏览器可播放的地址
        placeholder: 'mp4、webm 或 HLS 直播 .m3u8 地址',
        value: 'https://www.w3school.com.cn//i/movie.ogg',
      },
      {
        type: 'el-switch',
        label: '循环播放',
        name: 'isLoop',
        required: false,
        placeholder: '',
        value: false,
      },
      {
        type: 'el-switch',
        label: '自动播放(静音)',
        name: 'autoplay',
        required: false,
        placeholder: '',
        value: false,
      },
    ],
    // 数据
    data: [],
    // 坐标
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
        value: 300,
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '该容器在1080px大屏中的高度',
        value: 200,
      },
    ],
  }
} satisfies WidgetTool