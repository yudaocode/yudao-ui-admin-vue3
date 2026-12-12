/**
 * 针对 https://github.com/xaboy/form-create-designer 封装的工具类
 */
import type { Ref } from 'vue'
import { isRef } from 'vue'
import formCreate from '@form-create/element-ui'
import { generateUUID } from '@/utils'
import type { Menu } from './types'
import {
  useAreaSelectRule,
  useDictSelectRule,
  useEditorRule,
  useIframeRule,
  useSelectRule,
  useUploadFileRule,
  useUploadImgRule,
  useUploadImgsRule
} from './rules'
import { apiSelectRule } from './rules/data'

/** 编码表单 Conf */
export const encodeConf = (designerRef: object) => {
  // @ts-ignore
  // 关联案例：https://gitee.com/yudaocode/yudao-ui-admin-vue3/pulls/834/
  return formCreate.toJson(designerRef.value.getOption())
}

/** 解码表单 Conf */
export const decodeConf = (conf: string) => {
  return formCreate.parseJson(conf)
}

/** 编码表单 Fields */
export const encodeFields = (designerRef: object) => {
  // @ts-ignore
  const rule = designerRef.value.getRule()
  const fields: string[] = []
  rule.forEach((item: any) => {
    fields.push(formCreate.toJson(item))
  })
  return fields
}

/** 历史表单 JSON 的组件类型 => 当前类型（与 Vben 一致） */
const LEGACY_COMPONENT_TYPES: Record<string, string> = {
  Editor: 'Tinymce',
  UploadFile: 'FileUpload',
  UploadImg: 'ImageUpload',
  UploadImgs: 'ImagesUpload'
}
/** 历史表单 JSON 的上传组件属性 => 当前属性 */
const LEGACY_UPLOAD_PROPS: Record<string, string> = {
  fileType: 'accept',
  fileSize: 'maxSize',
  limit: 'maxNumber'
}
const UPLOAD_COMPONENT_TYPES = new Set(['FileUpload', 'ImageUpload', 'ImagesUpload'])

/**
 * 转换历史表单 JSON 的组件类型和上传属性（递归子组件、子表单），保存时只会写出当前的类型和属性
 *
 * @param rule 组件的生成规则，原地修改
 */
export const normalizeLegacyRule = <T>(rule: T): T => {
  if (Array.isArray(rule)) {
    rule.forEach((item) => normalizeLegacyRule(item))
    return rule
  }
  if (!rule || typeof rule !== 'object') {
    return rule
  }
  const item = rule as Record<string, any>
  if (LEGACY_COMPONENT_TYPES[item.type]) {
    item.type = LEGACY_COMPONENT_TYPES[item.type]
  }
  // 设计器根据 _fc_drag_tag 找到组件的属性配置
  if (LEGACY_COMPONENT_TYPES[item._fc_drag_tag]) {
    item._fc_drag_tag = LEGACY_COMPONENT_TYPES[item._fc_drag_tag]
  }
  const props = item.props
  if (props && typeof props === 'object') {
    if (UPLOAD_COMPONENT_TYPES.has(item.type)) {
      Object.entries(LEGACY_UPLOAD_PROPS).forEach(([legacyKey, key]) => {
        if (!(legacyKey in props)) {
          return
        }
        if (props[key] === undefined) {
          props[key] = props[legacyKey]
        }
        delete props[legacyKey]
      })
    }
    // 子表单在 props.rule，表格表单在 props.columns[].rule
    normalizeLegacyRule(props.rule)
    if (Array.isArray(props.columns)) {
      props.columns.forEach((column) => normalizeLegacyRule(column?.rule))
    }
  }
  normalizeLegacyRule(item.children)
  return rule
}

/** 解码表单 Fields */
export const decodeFields = (fields: string[]) => {
  const rule: object[] = []
  fields.forEach((item) => {
    rule.push(normalizeLegacyRule(formCreate.parseJson(item)))
  })
  return rule
}

/** 设置表单的 Conf 和 Fields，适用 FcDesigner 场景 */
export const setConfAndFields = (designerRef: object, conf: string, fields: string[]) => {
  // @ts-ignore
  designerRef.value.setOption(decodeConf(conf))
  // @ts-ignore
  designerRef.value.setRule(decodeFields(fields))
}

/** 设置表单的 Conf 和 Fields，适用 form-create 场景 */
export const setConfAndFields2 = (
  detailPreview: object,
  conf: string,
  fields: string[],
  value?: object
) => {
  if (isRef(detailPreview)) {
    // @ts-ignore
    detailPreview = detailPreview.value
  }

  // @ts-ignore
  detailPreview.option = decodeConf(conf)
  // @ts-ignore
  detailPreview.rule = decodeFields(fields)

  if (value) {
    // @ts-ignore
    detailPreview.value = value
  }
}

export function makeRequiredRule() {
  return {
    type: 'Required',
    field: 'formCreate$required',
    title: '是否必填'
  }
}

export const localeProps = (t, prefix, rules) => {
  return rules.map((rule) => {
    if (rule.field === 'formCreate$required') {
      rule.title = t('props.required') || rule.title
    } else if (rule.field && rule.field !== '_optionType') {
      rule.title = t('components.' + prefix + '.' + rule.field) || rule.title
    }
    return rule
  })
}

/**
 * 解析表单组件的  field, title 等字段（递归，如果组件包含子组件）
 *
 * @param rule  组件的生成规则 https://www.form-create.com/v3/guide/rule
 * @param fields 解析后表单组件字段
 * @param parentTitle  如果是子表单，子表单的标题，默认为空
 */
export const parseFormFields = (
  rule: Record<string, any>,
  fields: Array<Record<string, any>> = [],
  parentTitle: string = ''
) => {
  const { type, field, $required, title: tempTitle, children } = rule
  if (field && tempTitle) {
    let title = tempTitle
    if (parentTitle) {
      title = `${parentTitle}.${tempTitle}`
    }
    let required = false
    if ($required) {
      required = true
    }
    const item: Record<string, any> = {
      field,
      title,
      type,
      required
    }
    // DONE 子表单 需要处理子表单字段
    // 子表单（表格表单、子表单）：解析其子字段，用于配置子字段权限
    if (isSubForm(rule)) {
      item.children = parseSubFormFields(rule)
    }
    fields.push(item)
  }
  if (children && Array.isArray(children)) {
    children.forEach((rule) => {
      parseFormFields(rule, fields)
    })
  }
}

/** 表格表单（tableForm）的类型 */
export const TABLE_FORM_TYPE = 'tableForm'
/** 子表单（group）的类型 */
export const GROUP_FORM_TYPE = 'group'

/** 是否为子表单：表格表单、子表单，值都是对象数组 */
export const isSubForm = (rule?: Record<string, any>) => {
  return rule?.type === TABLE_FORM_TYPE || rule?.type === GROUP_FORM_TYPE
}

/**
 * 解析子表单的子字段：表格表单在 props.columns[].rule，子表单在 props.rule
 *
 * @param rule 子表单的生成规则
 * @return 子字段；表格表单的 title 优先使用列名
 */
export const parseSubFormFields = (rule: Record<string, any>) => {
  const fields: Array<{ field: string; title: string; rule: Record<string, any> }> = []
  if (rule.type === TABLE_FORM_TYPE) {
    rule.props?.columns?.forEach((column: Record<string, any>) => {
      collectFieldRules(column.rule).forEach((item) => {
        fields.push({
          field: item.field,
          title: column.label || item.title || item.field,
          rule: item
        })
      })
    })
  } else if (rule.type === GROUP_FORM_TYPE) {
    collectFieldRules(rule.props?.rule).forEach((item) => {
      fields.push({ field: item.field, title: item.title || item.field, rule: item })
    })
  }
  return fields
}

/** 收集组件规则中的字段：递归布局组件，不进入字段组件内部 */
export const collectFieldRules = (
  rules?: Array<Record<string, any>>,
  fieldRules: Array<Record<string, any>> = []
) => {
  rules?.forEach((rule) => {
    if (!rule || typeof rule !== 'object') {
      return
    }
    if (rule.field) {
      fieldRules.push(rule)
    } else {
      collectFieldRules(rule.children, fieldRules)
    }
  })
  return fieldRules
}

/**
 * 表单设计器增强 hook
 * 新增
 * - 文件上传
 * - 单图上传
 * - 多图上传
 * - 字典选择器
 * - 用户选择器
 * - 部门选择器
 * - 富文本
 */
export const useFormCreateDesigner = async (designer: Ref) => {
  const editorRule = useEditorRule()
  const uploadFileRule = useUploadFileRule()
  const uploadImgRule = useUploadImgRule()
  const uploadImgsRule = useUploadImgsRule()

  /**
   * 构建表单组件
   */
  const buildFormComponents = () => {
    // 移除自带的上传组件规则，使用 uploadFileRule、uploadImgRule、uploadImgsRule 替代
    designer.value?.removeMenuItem('upload')
    // 移除自带的富文本组件规则，使用 editorRule 替代
    designer.value?.removeMenuItem('fcEditor')
    const iframeRule = useIframeRule()
    const areaSelectRule = useAreaSelectRule()
    const components = [
      editorRule,
      uploadFileRule,
      uploadImgRule,
      uploadImgsRule,
      iframeRule,
      areaSelectRule
    ]
    components.forEach((component) => {
      // 插入组件规则
      designer.value?.addComponent(component)
      // 插入拖拽按钮到 `main` 分类下
      designer.value?.appendMenuItem('main', {
        icon: component.icon,
        name: component.name,
        label: component.label
      })
    })
  }

  const userSelectRule = useSelectRule({
    name: 'UserSelect',
    label: '用户选择器',
    icon: 'icon-user-o',
    props: [
      {
        type: 'switch',
        field: 'defaultCurrentUser',
        title: '默认选中当前用户',
        value: false
      }
    ]
  })
  const deptSelectRule = useSelectRule({
    name: 'DeptSelect',
    label: '部门选择器',
    icon: 'icon-address-card-o',
    props: [
      {
        type: 'select',
        field: 'returnType',
        title: '返回值类型',
        value: 'id',
        options: [
          { label: '部门编号', value: 'id' },
          { label: '部门名称', value: 'name' }
        ]
      },
      {
        type: 'switch',
        field: 'defaultCurrentDept',
        title: '默认选中当前部门',
        value: false
      }
    ]
  })
  const dictSelectRule = useDictSelectRule()
  const apiSelectRule0 = useSelectRule({
    name: 'ApiSelect',
    label: '接口选择器',
    icon: 'icon-server',
    props: [...apiSelectRule],
    event: ['click', 'change', 'visibleChange', 'clear', 'blur', 'focus']
  })

  /**
   * 构建系统字段菜单
   */
  const buildSystemMenu = () => {
    // 移除自带的下拉选择器组件，使用 currencySelectRule 替代
    // designer.value?.removeMenuItem('select')
    // designer.value?.removeMenuItem('radio')
    // designer.value?.removeMenuItem('checkbox')
    const components = [userSelectRule, deptSelectRule, dictSelectRule, apiSelectRule0]
    const menu: Menu = {
      name: 'system',
      title: '系统字段',
      list: components.map((component) => {
        // 插入组件规则
        designer.value?.addComponent(component)
        // 插入拖拽按钮到 `system` 分类下
        return {
          icon: component.icon,
          name: component.name,
          label: component.label
        }
      })
    }
    designer.value?.addMenu(menu)
  }

  /**
   * 修复重复的字段 ID 问题
   * 当复制组件时，自动为新组件生成新的字段 ID
   *
   * 对应 issue：https://gitee.com/yudaocode/yudao-ui-admin-vue3/issues/ICM22X
   */
  const fixDuplicateFields = () => {
    // 获取当前所有规则
    const rules = designer.value?.getRule() || []
    const fieldIds = new Set<string>()
    let hasChanges = false

    // 遍历所有规则，检测并修复重复的字段 ID
    rules.forEach((rule: any) => {
      if (rule.field) {
        if (fieldIds.has(rule.field)) {
          // 发现重复，生成新的ID
          const oldField = rule.field
          const newField = generateUUID()
          console.log(`[FormCreate] 检测到重复字段ID: ${oldField}, 已自动更新为: ${newField}`)
          rule.field = newField
          hasChanges = true
        } else {
          fieldIds.add(rule.field)
        }
      }
    })

    // 如果有重复字段被修复，更新设计器
    if (hasChanges) {
      designer.value?.setRule(rules)
    }

    return hasChanges
  }

  onMounted(async () => {
    await nextTick()
    buildFormComponents()
    buildSystemMenu()

    // 监听设计器内容变化，自动修复重复字段ID
    let isFixing = false // 防止无限循环
    watch(
      () => designer.value?.getRule(),
      async () => {
        if (!isFixing) {
          isFixing = true
          await nextTick()
          fixDuplicateFields()
          isFixing = false
        }
      },
      { deep: true }
    )
  })
}
