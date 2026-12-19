<!--
 * @Descripttion: 大屏设计器-右区动态表单
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   qianlishi
 * @Last Modified time: 2022-3-14 14:04:24
 !-->
<script lang="ts" setup>
//  下面 <style> 其余规则保留：不带 scoped、挂在 .aj-dashboard-designer 下，覆盖的是整个设计器右侧面板里 Element Plus 表单项、标签、单选、折叠面板的深色样式，
//  其他配置子组件也依赖它们，改成 UnoCSS 只能逐个元素加类且够不到组件内部节点。
//  U2 补（其他配置控件）：ComponentLinkage、CustomColorComponents、MultiIframeManager、ImageSelect 的静态布局改成 UnoCSS 类；
//  弹窗、表格的 Element Plus 内部覆盖仍在各自 <style>，其余控件（CustomUpload、DynamicAddTable、DynamicAddRadar 等）本身没有样式块
import { cloneDeep } from '@/utils'

import ColorPicker from './color-picker.vue'
import JsonCodeEditor from './json-code-editor.vue'
import dynamicComponents from './dynamic-components.vue'
import customColorComponents from './custom-color-components.vue'
import customNameComponents from './custom-name-components.vue'
import DynamicAddTable from './dynamic-add-table.vue'
import customUpload from './custom-upload.vue'
import DynamicAddRadar from './dynamic-add-radar.vue'
import componentLinkage from './component-linkage.vue'
import imageSelect from './image-select.vue'
import multiIframeManager from './multi-iframe-manager.vue'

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
const emit = defineEmits<{
  onChanged: [formData: Record<string, any>]
}>()
const message = useMessage()

const formData = ref<Record<string, any>>({})
const inputShow = ref<Record<string, boolean>>({}) // 控制表单是否显示
const dialogVisibleStaticData = ref(false)
const staticDataError = ref('') // 静态数据的 JSON 校验错误
const methodsVisible = ref(false)

/** 无论哪个输入框改变 都需要触发事件 将值回传 */
function changed(val, key) {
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

// 按输入用途去掉首尾空格的文本项：地址、数值范围、行数，以及要和选项编码、数据比较的默认值、条件值。
// 其余文本（标题、文本内容、提示语、坐标名、简介等展示文本）保留用户输入的空格
const TRIMMED_TEXT_NAMES = new Set([
  'linkAdress',
  'videoAdress',
  'textRowsNum',
  'defaultValue',
  'conditionValue'
])

/**
 * 文本输入提交（change：失焦、回车）时的值。不在输入过程中 trim（v-model.trim 每次输入都去掉首尾空格，
 * 末尾敲的空格会被立即吞掉、只能在中间插入）；需要去空格的项在提交时去一次
 */
function normalizeText(val, name: string) {
  return typeof val === 'string' && (TRIMMED_TEXT_NAMES.has(name) || /^(min|max)[XY]/.test(name))
    ? val.trim()
    : val
}

/**
 * 配置默认值里的数字有不少写成字符串（如 '1920'），Element Plus 的数字输入框只接受数字：
 * 显示时转成数字，存储的值在用户改动之前保持原样
 */
function toInputNumber(val) {
  if (val === '' || val === null || val === undefined) {
    return undefined
  }
  const num = Number(val)
  return Number.isNaN(num) ? undefined : num
}

/** 当前配置项里的图片位（image-select）名称，按配置顺序；多于一个（如轮播图的图片1 ~ 图片6）时图片库可多选 */
const imageSlotNames = computed(() =>
  (props.options || [])
    .filter((item) => isShowForm(item, '[object Object]') && item.type == 'image-select')
    .map((item) => item.name)
)

/** 图片库多选：从当前图片位起按选中顺序依次填入后面的图片位，超出图片位个数的不填并提示，填完一次性回传 */
function fillImageSlots(name: string, urls: string[]) {
  const slots = imageSlotNames.value.slice(imageSlotNames.value.indexOf(name))
  urls.slice(0, slots.length).forEach((url, i) => {
    formData.value[slots[i]] = url
  })
  if (urls.length > slots.length) {
    message.warning(
      `从当前图片位起只有 ${slots.length} 个图片位，其余 ${urls.length - slots.length} 张未填入`
    )
  }
  emit('onChanged', formData.value)
}

/** 提交配置并关闭弹窗 */
function saveData() {
  emit('onChanged', formData.value)
  dialogVisibleStaticData.value = false
  methodsVisible.value = false
}

/** 静态数据 */
function addStaticData() {
  dialogVisibleStaticData.value = true
}

/** 静态数据确定：JSON 不合法时提示实际错误，不关闭弹窗 */
function saveStaticData() {
  if (staticDataError.value) {
    message.error(`JSON 格式错误：${staticDataError.value}`)
    return
  }
  saveData()
}

/** 关闭弹窗 */
function handleClose() {
  dialogVisibleStaticData.value = false
  methodsVisible.value = false
}

/** 组件属性 数据是否展示动态还是静态数据 */
function isShowData() {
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

/**
 * 组件拖入、切换时 赋值
 * 每次只按当前配置项重建表单值，不沿用上一个组件的 formData：否则保存时会把上个组件的字段（如文本的 fontSize）混进当前组件。
 * 折叠分组里的值同样复制：颜色、名称等数组在表单里原地修改时，不改到配置项、不与其他组件共用
 */
function setDefaultValue() {
  const data: Record<string, any> = {}
  if (props.options && props.options.length > 0) {
    for (let i = 0; i < props.options.length; i++) {
      const obj = props.options[i]
      if (Object.prototype.toString.call(obj) == '[object Object]') {
        data[props.options[i].name] = cloneDeep(props.options[i].value)
      } else if (Object.prototype.toString.call(obj) == '[object Array]') {
        for (let j = 0; j < obj.length; j++) {
          const list = obj[j].list
          list.forEach((el) => {
            data[el.name] = cloneDeep(el.value)
          })
        }
      }
    }
  }
  formData.value = data
}

/** 是否显示 那种格式 */
function isShowForm(val, type) {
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
              :min="item.options?.min"
              :max="item.options?.max"
              :precision="item.options?.precision"
              controls-position="right"
              @change="changed($event, item.name)"
            />

            <el-input
              v-if="item.type == 'el-input-text'"
              v-model="formData[item.name]"
              :disabled="item.disabled"
              type="text"
              size="small"
              placeholder="请输入内容"
              clearable
              @change="changed(normalizeText($event, item.name), item.name)"
            />

            <el-input
              v-if="item.type == 'el-input-textarea'"
              v-model="formData[item.name]"
              type="textarea"
              size="small"
              :rows="2"
              :disabled="item.disabled"
              placeholder="请输入内容"
              @change="changed(normalizeText($event, item.name), item.name)"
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
              :multiple="imageSlotNames.length > 1"
              @change="changed($event, item.name)"
              @select-multiple="(urls) => fillImageSlots(item.name, urls)"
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
              <JsonCodeEditor
                v-model="formData[item.name]"
                mode="code"
                height="400px"
                @validate="staticDataError = $event.valid ? '' : $event.message!"
              />
              <template #footer>
                <span class="dialog-footer">
                  <el-button @click="dialogVisibleStaticData = false">取 消</el-button>
                  <el-button type="primary" @click="saveStaticData">确 定</el-button>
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
                v-model="formData[item.name]"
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
                    :min="itemChildList.options?.min"
                    :max="itemChildList.options?.max"
                    :precision="itemChildList.options?.precision"
                    controls-position="right"
                    :placeholder="itemChildList.placeholder"
                    @change="changed($event, itemChildList.name)"
                  />

                  <el-input
                    v-if="itemChildList.type == 'el-input-text'"
                    v-model="formData[itemChildList.name]"
                    :disabled="item.disabled"
                    type="text"
                    size="small"
                    placeholder="请输入内容"
                    clearable
                    @change="changed(normalizeText($event, itemChildList.name), itemChildList.name)"
                  />

                  <el-input
                    v-if="itemChildList.type == 'el-input-textarea'"
                    v-model="formData[itemChildList.name]"
                    :disabled="item.disabled"
                    size="small"
                    type="textarea"
                    :rows="2"
                    placeholder="请输入内容"
                    @change="changed(normalizeText($event, itemChildList.name), itemChildList.name)"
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
