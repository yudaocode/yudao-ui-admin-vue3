<script lang="tsx">
import type { PropType } from 'vue'
import type { DictDataType } from '@/utils/dict'
import { computed, defineComponent } from 'vue'

import { ElTag } from 'element-plus'

import { isHexColor } from '@/utils/color'
import { getStringDictOptions } from '@/utils/dict'
import { isBoolean, isNumber, isString } from '@/utils'

export default defineComponent({
  name: 'DictTag',
  props: {
    type: {
      type: String as PropType<string>,
      required: true
    },
    value: {
      type: [String, Number, Boolean, Array],
      required: true
    },
    separator: {
      type: String as PropType<string>,
      default: ','
    }, // 字符串分隔符，仅 value 为字符串时生效
    gutter: {
      type: String as PropType<string>,
      default: '5px'
    } // 标签间距，参考 el-row 的 gutter
  },
  setup(props) {
    const valueArr: any = computed(() => {
      // 1. 是 Number 类型和 Boolean 类型的情况
      if (isNumber(props.value) || isBoolean(props.value)) {
        return [String(props.value)]
      }
      // 2. 是字符串（按 separator 拆分）
      else if (isString(props.value)) {
        return props.value.split(props.separator)
      }
      // 3. 数组
      else if (Array.isArray(props.value)) {
        return props.value.map(String)
      }
      return []
    }) // 统一为字符串数组，与字典值比较

    /** 渲染字典标签 */
    const renderDictTag = () => {
      if (!props.type) {
        return null
      }
      // 解决自定义字典标签值为零时标签不渲染的问题
      if (props.value === undefined || props.value === null || props.value === '') {
        return null
      }
      const dictOptions = getStringDictOptions(props.type)

      return (
        <div class="dict-tag inline-flex items-center justify-center" style={{ gap: props.gutter }}>
          {dictOptions.map((dict: DictDataType) => {
            if (valueArr.value.includes(dict.value)) {
              // primary / default 按默认样式渲染；只在本地计算，不改写 getStringDictOptions 返回的字典缓存
              const tagType =
                dict.colorType + '' === 'primary' || dict.colorType + '' === 'default'
                  ? undefined
                  : dict.colorType || undefined
              return (
                // 添加标签的文字颜色为白色，解决自定义背景颜色时标签文字看不清的问题
                <ElTag
                  style={dict?.cssClass ? 'color: #fff' : ''}
                  type={tagType}
                  color={dict?.cssClass && isHexColor(dict?.cssClass) ? dict?.cssClass : ''}
                  disableTransitions={true}
                >
                  {dict?.label}
                </ElTag>
              )
            }
          })}
        </div>
      )
    }
    return () => renderDictTag()
  }
})
</script>
