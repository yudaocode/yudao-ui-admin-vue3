/**
 * 针对 https://github.com/xaboy/form-create-designer 封装的工具类
 */
import type { Rule } from '@form-create/element-ui'
import type { MaybeRef, Ref } from 'vue'
import type { FormCreatePreview, Menu } from './types'

import { isRef } from 'vue'

import formCreate from '@form-create/element-ui'

import { generateUUID } from '@/utils'

import {
  useAreaSelectRule,
  useDictSelectRule,
  useEditorRule,
  useIframeRule,
  useSelectRule,
  useUploadFileRule,
  useUploadImageRule,
  useUploadImagesRule
} from './rules'
import { apiSelectRule } from './rules/data'

/** 编码表单 Conf */
export function encodeConf(designerRef: Ref) {
  // 关联案例：https://gitee.com/yudaocode/yudao-ui-admin-vue3/pulls/834/
  return formCreate.toJson(designerRef.value.getOption())
}

/** 解码表单 Conf */
export function decodeConf(conf: string) {
  return formCreate.parseJson(conf)
}

/** 编码表单 Fields */
export function encodeFields(designerRef: Ref) {
  const rule = designerRef.value.getRule()
  const fields: string[] = []
  rule.forEach((item: any) => {
    fields.push(formCreate.toJson(item))
  })
  return fields
}

/** 解码表单 Fields */
export function decodeFields(fields: string[]) {
  const rule: Rule[] = []
  fields.forEach((item) => {
    rule.push(formCreate.parseJson(item))
  })
  return rule
}

/** 设置表单的 Conf 和 Fields，适用 FcDesigner 场景 */
export function setConfAndFields(designerRef: Ref, conf: string, fields: string[]) {
  designerRef.value.setOption(decodeConf(conf))
  designerRef.value.setRule(decodeFields(fields))
}

/** 设置表单的 Conf 和 Fields，适用 form-create 场景 */
export function setPreviewConfAndFields(
  detailPreview: MaybeRef<FormCreatePreview>,
  conf: string,
  fields: string[],
  value?: FormCreatePreview['value']
) {
  const preview = isRef(detailPreview) ? detailPreview.value : detailPreview
  preview.option = decodeConf(conf)
  preview.rule = decodeFields(fields)
  if (value) {
    preview.value = value
  }
}

/** 生成「是否必填」配置项 */
export function makeRequiredRule() {
  return {
    type: 'Required',
    field: 'formCreate$required',
    title: '是否必填'
  }
}

/** 翻译配置项标题 */
export function localeProps(t: (msg: string) => any, prefix: string, rules: any[]) {
  return rules.map((rule: { field: string; title: any }) => {
    if (rule.field === 'formCreate$required') {
      rule.title = t('props.required') || rule.title
    } else if (rule.field && rule.field !== '_optionType') {
      rule.title = t(`components.${prefix}.${rule.field}`) || rule.title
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
export function parseFormFields(
  rule: Record<string, any>,
  fields: Array<Record<string, any>> = [],
  parentTitle: string = ''
) {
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

export const TABLE_FORM_TYPE = 'tableForm' // 表格表单（tableForm）的类型
export const GROUP_FORM_TYPE = 'group' // 子表单（group）的类型

/** 是否为子表单：表格表单、子表单，值都是对象数组 */
export function isSubForm(rule?: Record<string, any>) {
  return rule?.type === TABLE_FORM_TYPE || rule?.type === GROUP_FORM_TYPE
}

/**
 * 解析子表单的子字段：表格表单在 props.columns[].rule，子表单在 props.rule
 *
 * @param rule 子表单的生成规则
 * @return 子字段；表格表单的 title 优先使用列名
 */
export function parseSubFormFields(rule: Record<string, any>) {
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
export function collectFieldRules(
  rules?: Array<Record<string, any>>,
  fieldRules: Array<Record<string, any>> = []
) {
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
export async function useFormCreateDesigner(designer: Ref) {
  const editorRule = useEditorRule()
  const uploadFileRule = useUploadFileRule()
  const uploadImageRule = useUploadImageRule()
  const uploadImagesRule = useUploadImagesRule()
  const iframeRule = useIframeRule()
  const areaSelectRule = useAreaSelectRule()

  /** 构建表单组件 */
  function buildFormComponents() {
    // 移除自带的上传组件规则，使用 uploadFileRule、uploadImageRule、uploadImagesRule 替代
    designer.value?.removeMenuItem('upload')
    // 移除自带的富文本组件规则，使用 editorRule 替代
    designer.value?.removeMenuItem('fcEditor')
    const components = [
      editorRule,
      uploadFileRule,
      uploadImageRule,
      uploadImagesRule,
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

  /** 构建系统字段菜单 */
  function buildSystemMenu() {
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
   * 修复重复的字段 ID 问题：复制组件时，设计器只替换由字母、数字、下划线组成的字段 ID，Vue3 自定义组件规则生成的带 `-` 的 UUID 字段会重复。
   * 复制结果可能在栅格等布局组件内部，所以递归检查布局组件的字段
   *
   * 对应 issue：https://gitee.com/yudaocode/yudao-ui-admin-vue3/issues/ICM22X
   */
  function fixDuplicateFields() {
    const rules = designer.value?.getRule() || []
    const fieldIds = new Set<string>()
    let hasChanges = false
    collectFieldRules(rules).forEach((rule) => {
      if (fieldIds.has(rule.field)) {
        rule.field = generateUUID()
        hasChanges = true
      } else {
        fieldIds.add(rule.field)
      }
    })
    if (hasChanges) {
      designer.value?.setRule(rules)
    }
    return hasChanges
  }

  onMounted(async () => {
    await nextTick()
    buildFormComponents()
    buildSystemMenu()

    // 监听设计器内容变化，自动修复重复的字段 ID
    let isFixing = false // 防止无限循环
    watch(
      () => designer.value?.getRule(),
      async () => {
        if (isFixing) {
          return
        }
        isFixing = true
        await nextTick()
        fixDuplicateFields()
        isFixing = false
      },
      { deep: true }
    )
  })
}
