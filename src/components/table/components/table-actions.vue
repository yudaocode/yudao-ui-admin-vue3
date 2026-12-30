<script lang="tsx">
import type { ComponentSize } from 'element-plus'
import type { ColumnPreference, TableColumn } from '../types'

import type { PropType } from 'vue'
import { defineComponent, unref, computed, ref } from 'vue'

import { ElDropdown, ElDropdownMenu, ElDropdownItem } from 'element-plus'

import { Icon } from '@/components/icon'
import { useI18n } from '@/hooks/web/useI18n'
import { useAppStore } from '@/store/modules/app'

import ColumnSetting from './column-setting.vue'

/** 让 div 形式的操作按钮支持键盘 Enter / 空格触发 */
function onKeyActivate(handler: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handler()
    }
  }
}

export default defineComponent({
  name: 'TableActions',
  components: {
    ColumnSetting
  },
  props: {
    columns: {
      type: Array as PropType<TableColumn[]>,
      default: () => []
    }, // 当前列（已叠加用户偏好的渲染列）
    defaultColumns: {
      type: Array as PropType<TableColumn[]>,
      default: undefined
    } // 列设置“还原”使用的默认列
  },
  // confirm 事件参数为 ColumnPreference[]（按草稿顺序，仅 key / hidden / fixed）
  emits: ['refresh', 'changSize', 'confirm'],
  setup(props, { emit }) {
    const appStore = useAppStore()
    const { t } = useI18n()
    const sizeMap = computed(() => appStore.sizeMap)
    const showSetting = ref(false)

    /** 触发刷新 */
    const refresh = () => {
      emit('refresh')
    }

    /** 切换表格尺寸 */
    const changSize = (size: ComponentSize) => {
      emit('changSize', size)
    }

    /** 提交列设置偏好 */
    const confirm = (preferences: ColumnPreference[]) => {
      emit('confirm', preferences)
    }

    /** 打开列设置 */
    const showColumnSetting = () => {
      showSetting.value = true
    }

    return () => (
      <>
        <div class="text-right h-28px flex items-center justify-end">
          <div
            title="刷新"
            aria-label="刷新"
            role="button"
            tabindex={0}
            class="w-30px h-20px flex items-center justify-end cursor-pointer"
            onClick={refresh}
            onKeydown={onKeyActivate(refresh)}
          >
            {/* 悬停时图标变为主题色 */}
            <Icon icon="ant-design:sync-outlined" hoverColor="var(--el-color-primary)" />
          </div>

          <ElDropdown trigger="click" onCommand={changSize}>
            {{
              default: () => {
                return (
                  <div
                    title="尺寸"
                    aria-label="尺寸"
                    class="w-30px h-20px flex items-center justify-end cursor-pointer"
                  >
                    <Icon
                      icon="ant-design:column-height-outlined"
                      hoverColor="var(--el-color-primary)"
                    />
                  </div>
                )
              },
              dropdown: () => {
                return (
                  <ElDropdownMenu>
                    {{
                      default: () => {
                        return unref(sizeMap).map((v) => {
                          return (
                            <ElDropdownItem key={v} command={v}>
                              {t(`size.${v}`)}
                            </ElDropdownItem>
                          )
                        })
                      }
                    }}
                  </ElDropdownMenu>
                )
              }
            }}
          </ElDropdown>

          <div
            title="列设置"
            aria-label="列设置"
            role="button"
            tabindex={0}
            class="w-30px h-20px flex items-center justify-end cursor-pointer"
            onClick={showColumnSetting}
            onKeydown={onKeyActivate(showColumnSetting)}
          >
            <Icon icon="ant-design:setting-outlined" hoverColor="var(--el-color-primary)" />
          </div>
        </div>
        <ColumnSetting
          v-model={showSetting.value}
          columns={props.columns}
          defaultColumns={props.defaultColumns}
          onConfirm={confirm}
        />
      </>
    )
  }
})
</script>
