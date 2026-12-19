<!-- 商品发布 - 库存价格 - 属性列表 -->
<script lang="ts" setup>
import type { ProductPropertyValueRespVO } from '@/api/mall/product/property'
import type { PropertyAndValues } from '@/views/mall/product/spu/components'

import { createPropertyValue, getSimplePropertyValueList } from '@/api/mall/product/property'

defineOptions({ name: 'ProductAttributes' })

const props = withDefaults(
  defineProps<{
    propertyList?: PropertyAndValues[]
    isDetail?: boolean // 是否作为详情组件
  }>(),
  {
    propertyList: () => [],
    isDetail: false
  }
)
const emit = defineEmits<{
  success: [attributeList: PropertyAndValues[]]
}>()

const { t } = useI18n()
const message = useMessage()

const inputValue = ref('')
const attributeIndex = ref<number | null>(null) // 获取焦点时记录当前属性项的index
const inputVisible = computed(() => (index: number) => {
  if (attributeIndex.value === null) {
    return false
  }
  if (attributeIndex.value === index) {
    return true
  }
})
const inputRef = ref<any[]>([]) // 标签输入框
const attributeList = ref<PropertyAndValues[]>([])
const attributeOptions = ref([] as ProductPropertyValueRespVO[]) // 商品属性值下拉选项

/** 解决 ref 在 v-for 中的获取问题 */
function setInputRef(el: any) {
  if (el === null || typeof el === 'undefined') {
    return
  }
  // 如果不存在 id 相同的元素才添加
  if (!inputRef.value.some((item) => item.inputRef?.attributes.id === el.inputRef?.attributes.id)) {
    inputRef.value.push(el)
  }
}

/** 删除属性值 */
function handleCloseValue(index: number, valueIndex: number) {
  attributeList.value[index].values?.splice(valueIndex, 1)
}

/** 删除属性 */
function handleCloseProperty(index: number) {
  attributeList.value?.splice(index, 1)
  emit('success', attributeList.value)
}

/** 显示输入框并获取焦点 */
async function showInput(index: number) {
  attributeIndex.value = index
  inputRef.value[index]?.focus()
  // 加载属性值选项
  await getAttributeOptions(attributeList.value[index]!.id)
}

/** 输入框失去焦点或点击回车时触发 */
async function handleInputConfirm(index: number, propertyId: number) {
  if (inputValue.value) {
    // 1. 重复添加校验
    const values = attributeList.value[index]!.values || []
    if (values.find((item) => item.name === inputValue.value)) {
      message.warning('已存在相同属性值，请重试')
      attributeIndex.value = null
      inputValue.value = ''
      return
    }

    // 2.1 情况一：属性值已存在，则直接使用并结束
    const existValue = attributeOptions.value.find((item) => item.name === inputValue.value)
    if (existValue) {
      attributeIndex.value = null
      inputValue.value = ''
      values.push({ id: existValue.id!, name: existValue.name })
      attributeList.value[index]!.values = values
      emit('success', attributeList.value)
      return
    }

    // 2.2 情况二：新属性值，则进行保存
    try {
      const id = await createPropertyValue({ propertyId, name: inputValue.value })
      values.push({ id, name: inputValue.value })
      attributeList.value[index]!.values = values
      message.success(t('common.createSuccess'))
      emit('success', attributeList.value)
    } finally {
      attributeIndex.value = null
      inputValue.value = ''
    }
    return
  }
  attributeIndex.value = null
  inputValue.value = ''
}

/** 加载商品属性值选项 */
async function getAttributeOptions(propertyId: number) {
  attributeOptions.value = await getSimplePropertyValueList(propertyId)
}

watch(
  () => props.propertyList,
  (data) => {
    if (!data) {
      return
    }
    attributeList.value = data
  },
  {
    deep: true,
    immediate: true
  }
)
</script>

<template>
  <el-col v-for="(item, index) in attributeList" :key="index">
    <div>
      <el-text class="mx-1">属性名：</el-text>
      <el-tag :closable="!isDetail" class="mx-1" type="success" @close="handleCloseProperty(index)">
        {{ item.name }}
      </el-tag>
    </div>
    <div>
      <el-text class="mx-1">属性值：</el-text>
      <el-tag
        v-for="(value, valueIndex) in item.values"
        :key="value.id"
        :closable="!isDetail"
        class="mx-1"
        @close="handleCloseValue(index, valueIndex)"
      >
        {{ value.name }}
      </el-tag>
      <el-select
        v-show="inputVisible(index)"
        :id="`input${index}`"
        :ref="setInputRef"
        v-model="inputValue"
        :reserve-keyword="false"
        allow-create
        class="!w-30"
        default-first-option
        filterable
        size="small"
        @blur="handleInputConfirm(index, item.id)"
        @change="handleInputConfirm(index, item.id)"
        @keyup.enter="handleInputConfirm(index, item.id)"
      >
        <el-option
          v-for="item2 in attributeOptions"
          :key="item2.id"
          :label="item2.name"
          :value="item2.name"
        />
      </el-select>
      <el-button
        v-show="!inputVisible(index)"
        class="button-new-tag ml-1"
        size="small"
        @click="showInput(index)"
      >
        + 添加
      </el-button>
    </div>
    <el-divider class="my-10px" />
  </el-col>
</template>
