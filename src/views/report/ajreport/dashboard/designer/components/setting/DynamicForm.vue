<!--
 * @Descripttion: 大屏设计器-右区动态表单
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   qianlishi
 * @Last Modified time: 2022-3-14 14:04:24
 !-->
<template>
  <div class="collapse-input-style">
    <el-form label-width="100px" label-position="left" @submit.prevent>
      <template v-for="(item, index) in options" :key="index">
        <div v-if="isShowForm(item, '[object Object]')">
          <el-form-item
            v-if="
              inputShow[item.name] &&
              item.type != 'dycustComponents' &&
              item.type != 'dynamic-add-table'
            "
            :label="item.label"
            :prop="item.name"
            :required="item.required"
          >
            <el-input-number
              v-if="item.type == 'el-input-number'"
              size="small"
              class="!w-full"
              :model-value="toInputNumber(formData[item.name])"
              @update:model-value="formData[item.name] = $event"
              :disabled="item.disabled"
              controls-position="right"
              @change="changed($event, item.name)"
            />

            <el-input
              v-if="item.type == 'el-input-text'"
              v-model.trim="formData[item.name]"
              :disabled="item.disabled"
              type="text"
              size="small"
              placeholder="请输入内容"
              clearable
              @change="changed($event, item.name)"
            />

            <el-input
              v-if="item.type == 'el-input-textarea'"
              v-model.trim="formData[item.name]"
              type="textarea"
              size="small"
              :rows="2"
              :disabled="item.disabled"
              placeholder="请输入内容"
              @change="changed($event, item.name)"
            />

            <el-switch
              v-if="item.type == 'el-switch'"
              v-model="formData[item.name]"
              placeholder="请输入内容"
              :disabled="item.disabled"
              @change="changed($event, item.name)"
            />
            <ColorPicker
              v-if="item.type == 'vue-color'"
              v-model:value="formData[item.name]"
              @change="(val) => changed(val, item.name)"
            />
            <customUpload
              v-if="item.type == 'custom-upload'"
              v-model:value="formData[item.name]"
              @change="changed($event, item.name)"
            />

            <imageSelect
              v-if="item.type == 'image-select'"
              v-model:value="formData[item.name]"
              @change="changed($event, item.name)"
            />
            <el-radio-group
              v-if="item.type == 'el-radio-group'"
              v-model="formData[item.name]"
              @change="(val) => changed(val, item.name)"
            >
              <el-radio
                v-for="itemChild in item.selectOptions"
                :key="itemChild.code"
                :value="itemChild.code"
              >
                {{ itemChild.name }}
              </el-radio>
            </el-radio-group>

            <el-select
              v-if="item.type == 'el-select'"
              size="small"
              :disabled="item.disabled"
              v-model="formData[item.name]"
              :multiple="item.multiple"
              clearable
              placeholder="请选择"
              @change="(val) => changed(val, item.name)"
            >
              <el-option
                v-for="itemChild in item.selectOptions"
                :key="itemChild.code"
                :label="itemChild.name"
                :value="itemChild.code"
              />
            </el-select>

            <el-slider
              v-if="item.type == 'el-slider'"
              v-model="formData[item.name]"
              @change="(val) => changed(val, item.name)"
              :step="item.options == null ? 1 : item.options.step"
              :min="item.options == null ? 1 : item.options.min"
              :max="item.options == null ? 100 : item.options.max"
              :show-stops="item.options == null ? false : item.options.showStops"
            />

            <el-button
              v-if="item.type == 'el-button'"
              type="primary"
              size="small"
              plain
              @click="addStaticData"
            >
              编辑
            </el-button>

            <el-button
              v-if="item.type == 'methods'"
              type="primary"
              size="small"
              @click="methodsVisible = true"
            >
              添加事件
            </el-button>

            <!-- 弹窗 -->
            <el-dialog
              v-if="item.type == 'el-button'"
              title="代码编辑"
              v-model="dialogVisibleStaticData"
              width="50%"
              :before-close="handleClose"
            >
              <JsonEditor v-model="formData[item.name]" mode="code" height="400px" />
              <template #footer>
                <span class="dialog-footer">
                  <el-button @click="dialogVisibleStaticData = false">取 消</el-button>
                  <el-button type="primary" @click="saveData">确 定</el-button>
                </span>
              </template>
            </el-dialog>

            <el-dialog
              v-if="item.type == 'methods'"
              title="代码编辑"
              v-model="methodsVisible"
              width="50%"
              :before-close="handleClose"
            >
              <el-input
                v-model.trim="formData[item.name]"
                type="textarea"
                :rows="20"
                spellcheck="false"
              />
              <template #footer>
                <span class="dialog-footer">
                  <el-button @click="methodsVisible = false">取 消</el-button>
                  <el-button type="primary" @click="saveData">确 定</el-button>
                </span>
              </template>
            </el-dialog>
          </el-form-item>
          <dynamicComponents
            v-if="item.type == 'dycustComponents' && inputShow[item.name]"
            v-model:form-data="formData[item.name]"
            :chart-type="item.chartType"
            :dict-key="item.dictKey"
            @change="changed($event, item.name)"
          />
          <dynamic-add-table
            v-if="item.type == 'dynamic-add-table' && inputShow[item.name]"
            v-model:form-data="formData[item.name]"
            :chart-type="item.chartType"
            @change="changed($event, item.name)"
          />
          <dynamic-add-radar
            v-if="item.type == 'dynamic-add-radar' && inputShow[item.name]"
            v-model:form-data="formData[item.name]"
            :chart-type="item.chartType"
            @change="changed($event, item.name)"
          />
          <multiIframeManager
            v-if="item.type == 'multiIframeManager'"
            v-model:form-data="formData[item.name]"
            @change="(val) => changed(val, item.name)"
          />
        </div>
        <div v-else-if="isShowForm(item, '[object Array]')">
          <el-collapse accordion>
            <el-collapse-item
              v-for="(itemChild, indexChild) in item"
              :key="indexChild"
              :title="itemChild.name"
              :name="indexChild"
            >
              <template v-for="(itemChildList, idx) in itemChild.list" :key="idx">
                <el-form-item
                  :label="itemChildList.label"
                  :prop="itemChildList.name"
                  :required="itemChildList.required"
                >
                  <el-input-number
                    v-if="itemChildList.type == 'el-input-number'"
                    size="small"
                    class="!w-full"
                    :model-value="toInputNumber(formData[itemChildList.name])"
                    @update:model-value="formData[itemChildList.name] = $event"
                    :disabled="item.disabled"
                    controls-position="right"
                    :placeholder="itemChildList.placeholder"
                    @change="changed($event, itemChildList.name)"
                  />

                  <el-input
                    v-if="itemChildList.type == 'el-input-text'"
                    v-model.trim="formData[itemChildList.name]"
                    :disabled="item.disabled"
                    type="text"
                    size="small"
                    placeholder="请输入内容"
                    clearable
                    @change="changed($event, itemChildList.name)"
                  />

                  <el-input
                    v-if="itemChildList.type == 'el-input-textarea'"
                    v-model.trim="formData[itemChildList.name]"
                    :disabled="item.disabled"
                    size="small"
                    type="textarea"
                    :rows="2"
                    placeholder="请输入内容"
                    @change="changed($event, itemChildList.name)"
                  />

                  <el-switch
                    v-if="itemChildList.type == 'el-switch'"
                    v-model="formData[itemChildList.name]"
                    :disabled="item.disabled"
                    placeholder="请输入内容"
                    @change="changed($event, itemChildList.name)"
                  />

                  <ColorPicker
                    v-if="itemChildList.type == 'vue-color'"
                    v-model:value="formData[itemChildList.name]"
                    @change="(val) => changed(val, itemChildList.name)"
                  />

                  <el-radio-group
                    v-if="itemChildList.type == 'el-radio-group'"
                    v-model="formData[itemChildList.name]"
                    @change="(val) => changed(val, itemChildList.name)"
                  >
                    <el-radio
                      v-for="it in itemChildList.selectOptions"
                      :key="it.code"
                      :value="it.code"
                    >
                      {{ it.name }}
                    </el-radio>
                  </el-radio-group>

                  <el-select
                    v-if="itemChildList.type == 'el-select'"
                    size="small"
                    v-model="formData[itemChildList.name]"
                    clearable
                    placeholder="请选择"
                    @change="(val) => changed(val, itemChildList.name)"
                  >
                    <el-option
                      v-for="it in itemChildList.selectOptions"
                      :key="it.code"
                      :label="it.name"
                      :value="it.code"
                    />
                  </el-select>

                  <el-slider
                    v-if="itemChildList.type == 'el-slider'"
                    v-model="formData[itemChildList.name]"
                    @change="(val) => changed(val, itemChildList.name)"
                  />
                </el-form-item>
                <customColorComponents
                  v-if="itemChildList.type == 'customColor'"
                  v-model:form-data="formData[itemChildList.name]"
                  @change="changed($event, itemChildList.name)"
                />
                <customNameComponents
                  v-if="itemChildList.type == 'customName'"
                  v-model:form-data="formData[itemChildList.name]"
                  @change="changed($event, itemChildList.name)"
                />
                <componentLinkage
                  v-if="itemChildList.type == 'componentLinkage'"
                  v-model:form-data="formData[itemChildList.name]"
                  :layer-widget="layerWidget"
                  :widget-params-config="widgetParamsConfig"
                  :widget-index="widgetIndex"
                  @change="changed($event, itemChildList.name)"
                />
              </template>
            </el-collapse-item>
          </el-collapse>
        </div>
      </template>
    </el-form>
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：代码风格，要改成 vue3 么？DONE：V0 改成 <script setup>，字段类型、显示联动（relactiveDom）、默认值填充和 onChanged 回传都不变；去掉了没有用到的 JSON、代码编辑配置和调试输出
// TODO @AI：unocss？DONE：两处数字输入框的内联 style="width: 100%" 改成 UnoCSS 的 !w-full（压过 Element Plus 的 .el-input-number--small 固定 120px，与内联样式效果相同）
// TODO @AI：一些 style 是不是都去掉；vue 都看看噢；DONE（仅本文件，其他 vue 未处理）：本文件去掉了全仓库无元素使用的 .code-mirror 规则和无样式的 my-editor 类；
//  下面 <style> 其余规则保留：不带 scoped、挂在 .aj-dashboard-designer 下，覆盖的是整个设计器右侧面板里 Element Plus 表单项、标签、单选、折叠面板的深色样式，
//  其他配置子组件也依赖它们，改成 UnoCSS 只能逐个元素加类且够不到组件内部节点。其他 vue 文件的样式整理留给后续批
import ColorPicker from './ColorPicker.vue'
import { JsonEditor } from '@/components/JsonEditor'
import { cloneDeep } from 'lodash-es'
import dynamicComponents from './DynamicComponents.vue'
import customColorComponents from './CustomColorComponents.vue'
import customNameComponents from './CustomNameComponents.vue'
import DynamicAddTable from './DynamicAddTable.vue'
import customUpload from './CustomUpload.vue'
import DynamicAddRadar from './DynamicAddRadar.vue'
import componentLinkage from './ComponentLinkage.vue'
import imageSelect from './ImageSelect.vue'
import multiIframeManager from './MultiIframeManager.vue'

defineOptions({ name: 'DynamicForm' })

const props = defineProps({
  options: Array as PropType<any[]>,
  // 没有调用方传入，保留原来的属性：传入时整体替换表单值
  value: {
    type: [Object],
    default: () => {}
  },
  layerWidget: {
    type: Array as PropType<any[]>,
    default: () => []
  },
  widgetParamsConfig: {
    type: Array as PropType<any[]>,
    default: () => []
  },
  widgetIndex: {
    type: Number,
    default: -1
  }
})
const emit = defineEmits(['onChanged'])

const formData = ref<Record<string, any>>({})
const inputShow = ref<Record<string, boolean>>({}) // 控制表单是否显示
const dialogVisibleStaticData = ref(false)
const methodsVisible = ref(false)

/** 无论哪个输入框改变 都需要触发事件 将值回传 */
const changed = (val, key) => {
  if (val && val.extend) {
    formData.value[key] = val.value
  } else {
    formData.value[key] = val
  }

  emit('onChanged', formData.value)
  // key为当前用户操作的表单组件
  for (let i = 0; i < props.options!.length; i++) {
    const item = props.options![i]
    if (item.relactiveDom == key) {
      inputShow.value[item.name] = val == item.relactiveDomValue
      inputShow.value = Object.assign({}, inputShow.value)
    }
  }
}

/**
 * 配置默认值里的数字有不少写成字符串（如 '1920'），Element Plus 的数字输入框只接受数字：
 * 显示时转成数字，存储的值在用户改动之前保持原样
 */
const toInputNumber = (val) => {
  if (val === '' || val === null || val === undefined) return undefined
  const num = Number(val)
  return Number.isNaN(num) ? undefined : num
}

const saveData = () => {
  emit('onChanged', formData.value)
  dialogVisibleStaticData.value = false
  methodsVisible.value = false
}

/** 静态数据 */
const addStaticData = () => {
  dialogVisibleStaticData.value = true
}

const handleClose = () => {
  dialogVisibleStaticData.value = false
  methodsVisible.value = false
}

/** 组件属性 数据是否展示动态还是静态数据 */
const isShowData = () => {
  let currentData: any = {}
  const data: any[] = []
  for (let i = 0; i < props.options!.length; i++) {
    // 添加默认的inputShow值
    inputShow.value[props.options![i].name] = true
    if (props.options![i].selectValue) {
      currentData = props.options![i]
    } else {
      data.push(props.options![i])
    }
  }
  data.forEach((el) => {
    if (el.relactiveDomValue != currentData.value) {
      inputShow.value[el.name] = false
    }
  })
}

/** 组件拖入时 赋值 */
const setDefaultValue = () => {
  if (props.options && props.options.length > 0) {
    for (let i = 0; i < props.options.length; i++) {
      const obj = props.options[i]
      if (Object.prototype.toString.call(obj) == '[object Object]') {
        formData.value[props.options[i].name] = cloneDeep(props.options[i].value)
      } else if (Object.prototype.toString.call(obj) == '[object Array]') {
        for (let j = 0; j < obj.length; j++) {
          const list = obj[j].list
          list.forEach((el) => {
            formData.value[el.name] = el.value
          })
        }
      }
    }
    formData.value = Object.assign({}, formData.value)
  }
}

/** 是否显示 那种格式 */
const isShowForm = (val, type) => {
  return Object.prototype.toString.call(val) == type
}

watch(
  () => props.value,
  (newValue) => {
    formData.value = newValue || {}
  }
)
watch(
  () => props.options,
  () => {
    setDefaultValue()
    isShowData()
  }
)

isShowData()
setDefaultValue()
</script>

<style lang="scss">
.aj-dashboard-designer {
  .el-form-item {
    margin-bottom: 5px;
  }

  .el-form-item__label {
    font-size: 12px;
    color: #fff;
  }

  /* Element Plus 单选默认高 32px，原版约 18px，右侧配置面板里的单选行距按原版收紧 */
  .el-form-item__content .el-radio {
    height: 18px;
  }

  .el-collapse {
    border-top: none;
    border-bottom: none;
  }

  .el-collapse-item__header {
    height: 40px;
    font-size: 12px;
    font-weight: 300;
    line-height: 40px;
    color: #bcc9d4;
    background: transparent;
    border-color: #282e3a;
  }

  .el-collapse-item__wrap {
    background: transparent;
    border: none;
  }

  .el-collapse-item__content {
    padding-bottom: 0;
    background: transparent;
  }
}
</style>
