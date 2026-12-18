import { generateUUID } from '@/utils'
import { localeProps, makeRequiredRule } from '@/components/form-create/helpers'

/** 文件上传组件的表单设计器规则 */
export const useUploadFileRule = () => {
  const label = '文件上传'
  const name = 'FileUpload'
  return {
    icon: 'icon-upload',
    label,
    name,
    rule() {
      return {
        type: name,
        field: generateUUID(),
        title: label,
        info: '',
        $required: false,
        props: { maxNumber: 1 } // 新建字段默认单文件，显式写入规则；已有规则未配置数量时仍按 5 个
      }
    },
    props(_, { t }) {
      return localeProps(t, name + '.props', [
        makeRequiredRule(),
        {
          type: 'select',
          field: 'accept',
          title: '文件类型',
          value: ['doc', 'xls', 'ppt', 'txt', 'pdf'],
          options: [
            { label: 'doc', value: 'doc' },
            { label: 'xls', value: 'xls' },
            { label: 'ppt', value: 'ppt' },
            { label: 'txt', value: 'txt' },
            { label: 'pdf', value: 'pdf' }
          ],
          props: {
            multiple: true
          }
        },
        {
          type: 'switch',
          field: 'autoUpload',
          title: '是否在选取文件后立即进行上传',
          value: true
        },
        {
          type: 'switch',
          field: 'drag',
          title: '拖拽上传',
          value: false
        },
        {
          type: 'switch',
          field: 'showDescription',
          title: '是否显示提示',
          value: true
        },
        {
          type: 'inputNumber',
          field: 'maxSize',
          title: '大小限制(MB)',
          value: 5,
          props: { min: 0 }
        },
        {
          type: 'inputNumber',
          field: 'maxNumber',
          title: '数量限制',
          value: 5,
          props: { min: 1 }
        },
        {
          type: 'switch',
          field: 'disabled',
          title: '是否禁用',
          value: false
        }
      ])
    }
  }
}
