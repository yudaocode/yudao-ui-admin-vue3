<template>
  <div class="component-linkage">
    <el-button
      type="primary"
      size="small"
      :disabled="formData.length === layerWidget.length - 1"
      plain
      @click="handleAddClick"
    >
      <Icon icon="ep:plus" />
      新增
    </el-button>
    <el-table :data="formData" class="w-full">
      <el-table-column label="被联动组件名" align="left">
        <template #default="scope">
          <div
            class="h-30px w-80px border border-[#23466f] rounded-4px border-solid text-center leading-30px text-[#a9b2bc] [box-shadow:inset_0_0_3px_#23466f]"
            v-text="scope.row.widgetValue.split('-$-')[1]"
          ></div>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <span class="editor" @click="handleEditorClick(scope.$index)">
            <Icon icon="ep:edit" /> 编辑
          </span>
          <span
            class="ml-10px cursor-pointer text-[#409eff]"
            @click="handleDeleteClick(scope.$index)"
          >
            <Icon icon="ep:delete" /> 删除
          </span>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      :title="isAddFlag ? '新增' : '修改'"
      v-model="dialogVisible"
      width="30%"
      :before-close="handleClose"
    >
      <el-form :model="linkageForm" label-width="100px" @submit.prevent>
        <el-form-item label="被联动的组件">
          <el-select
            v-model="linkageForm.widgetValue"
            size="small"
            clearable
            placeholder="请选择"
            @change="handleChange"
          >
            <el-option
              v-for="(item, index) in layerWidget"
              :key="item.widgetId"
              :disabled="widgetIndex === index || widgetIdList.includes(index)"
              :label="item.label"
              :value="`${item.widgetId}-$-${item.label}-$-${index}`"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-show="linkageForm.widgetValue" class="mt-20px" label="参数配置">
          <div class="w-full">
            <div
              v-for="item in linkageForm.paramsConfig"
              :key="item.originKey"
              class="mb-20px flex flex-nowrap items-center"
            >
              <div class="mr-20px min-w-56px">{{ item.originKey }}</div>
              <div class="flex-1">
                <el-select
                  v-model="item.targetKey"
                  class="!w-full"
                  size="small"
                  clearable
                  placeholder="请选择"
                >
                  <el-option
                    v-for="paramKey in currentTargetParams"
                    :key="paramKey"
                    :label="paramKey"
                    :value="paramKey"
                  />
                </el-select>
              </div>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button size="small" @click="handleClose">取 消</el-button>
          <el-button size="small" type="primary" @click="handleSaveClick">确 定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
//  按钮名、删除、参数配置的静态布局写在模板的 UnoCSS 类上（编辑沿用 designer.scss 共用的 .editor）；
//  下面 <style> 只留弹窗的 Element Plus 内部节点覆盖（蓝色标题栏、内边距、标签颜色）
import { getOneConfigByCode } from '../../../components/core/linkage/linkageLogic'

defineOptions({ name: 'ComponentLinkage' })

const props = defineProps({
  formData: {
    type: Array as PropType<any[]>,
    default: () => []
  },
  // 当前设计器中所有组件的名称
  layerWidget: {
    type: Array as PropType<any[]>,
    default: () => []
  },
  // 当前设计器中所有组件的的数据集配置
  widgetParamsConfig: {
    type: Array as PropType<any[]>,
    default: () => []
  },
  // 当前操作的组件下标
  widgetIndex: {
    type: Number,
    default: -1
  }
})
const emit = defineEmits(['update:formData', 'change'])

const isAddFlag = ref(true) // true 新增， false 编辑
const indexEditor = ref(-1) // 编辑第几个数据
const linkageForm = ref<{ widgetValue: string; paramsConfig: any[] }>({
  widgetValue: '', // 选中的组件的名字
  paramsConfig: []
})
const dialogVisible = ref(false) // 显示弹窗

/** 当前选择联动的目标组件的下标 */
const targetIndex = computed(() => {
  if (!linkageForm.value.widgetValue) return -1
  return +linkageForm.value.widgetValue.split('-$-')[2]
})

/** 当前选择联动的目标组件的数据集参数 */
const currentTargetParams = computed(() => {
  try {
    return Object.keys(props.widgetParamsConfig[targetIndex.value].dynamicData.contextData)
  } catch {
    return []
  }
})

const widgetIdList = computed(() => {
  return props.formData.map((item) => {
    return +item.widgetValue.split('-$-')[0]
  })
})

/** 回传修改后的数组 */
const emitFormData = () => {
  emit('update:formData', props.formData)
  emit('change', props.formData)
}

/** 重置对象 */
const initFormDynamicData = () => {
  let paramsKey: string[] = []
  const dynamicParamsWidget = ['widgetButtonGroup', 'widget-table']
  // 监听回调抛错会中断整个表单的更新；删除组件后下标可能暂时越界，先判空
  const currentWidget = props.layerWidget[props.widgetIndex]
  if (!currentWidget) return
  if (dynamicParamsWidget.includes(currentWidget.code)) {
    // 参数不确定的 通过消息接收
    paramsKey = currentWidget.paramsKeys || []
  } else {
    const widgetConfigTemp = getOneConfigByCode(currentWidget.code)
    if (!widgetConfigTemp) return
    paramsKey = widgetConfigTemp.paramsKey
  }
  linkageForm.value = {
    widgetValue: '', // 选中的组件的名字
    paramsConfig: paramsKey.map((item) => {
      return {
        originKey: item,
        targetKey: ''
      }
    })
  }
}

const handleChange = () => {
  // 判断当前源联动组件是否是按钮
  const currentWidget = props.layerWidget[props.widgetIndex]
  if (currentWidget && 'widget-button' === currentWidget.code) {
    // 根据目标组件的参数个数来确定按钮组件的参数个数
    linkageForm.value.paramsConfig = [] // 每次切换都置空
    const paramKeys = Object.keys(
      props.widgetParamsConfig[targetIndex.value].dynamicData.contextData
    )
    paramKeys.forEach((param) => {
      linkageForm.value.paramsConfig.push({
        originKey: param,
        targetKey: ''
      })
    })
  }
}

/** 弹出框关闭 */
const handleClose = () => {
  dialogVisible.value = false
  initFormDynamicData()
}

/** 新增按钮 */
const handleAddClick = () => {
  initFormDynamicData()
  isAddFlag.value = true
  dialogVisible.value = true
}

/** 修改按钮 */
const handleEditorClick = (index) => {
  isAddFlag.value = false
  linkageForm.value = JSON.parse(JSON.stringify(props.formData[index]))
  dialogVisible.value = true
  indexEditor.value = index
}

/** 删除 */
const handleDeleteClick = (index) => {
  props.formData.splice(index, 1)
  emitFormData()
}

/** 确定 */
const handleSaveClick = () => {
  const obj = JSON.parse(JSON.stringify(linkageForm.value))
  if (isAddFlag.value) {
    // 新增
    props.formData.push(obj)
  } else {
    // 编辑
    props.formData[indexEditor.value] = obj
  }
  dialogVisible.value = false
  emitFormData()
}

watch(
  () => props.widgetIndex,
  (val) => {
    if (val !== -1) {
      initFormDynamicData()
    }
  },
  { immediate: true }
)
</script>

<style lang="scss">
.aj-dashboard-designer {
  .component-linkage {
    .el-dialog {
      --el-dialog-padding-primary: 0px;

      padding: 0;
      background: #1b1e25;

      /* 与原版一致：蓝色标题栏、白色标题和关闭按钮 */
      .el-dialog__header {
        padding: 16px;
        margin-right: 0;
        background-color: rgb(48 77 167);
      }

      .el-dialog__title {
        color: #fff;
      }

      .el-dialog__headerbtn .el-dialog__close {
        color: #fff;
      }

      .el-dialog__body {
        padding: 20px;
      }

      .el-dialog__footer {
        padding: 0 20px 20px;
      }

      .el-form-item__label {
        color: #c0c4cc;
      }
    }
  }
}
</style>
