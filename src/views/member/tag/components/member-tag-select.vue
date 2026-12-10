<script lang="ts" setup>
import type { MemberTagRespVO } from '@/api/member/tag'

import { getSimpleTagList } from '@/api/member/tag'

import TagForm from './form.vue'

defineOptions({ name: 'MemberTagSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number[]
    showAdd?: boolean // 是否显示“新增标签”按钮
  }>(),
  {
    modelValue: undefined,
    showAdd: false
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number[] | undefined]
}>()

defineExpose({
  showAdd: props.showAdd
})

const tagIds = computed({
  get() {
    return props.modelValue
  },
  set(value: number[] | undefined) {
    emit('update:modelValue', value)
  }
})

const tags = ref<MemberTagRespVO[]>([])
const formRef = ref<InstanceType<typeof TagForm>>()

/** 加载会员标签选项 */
async function loadTagOptions() {
  tags.value = await getSimpleTagList()
}

/** 新增会员标签 */
function handleForm() {
  return formRef.value?.open()
}

/** 初始化 */
onMounted(loadTagOptions)
</script>

<template>
  <el-select v-model="tagIds" placeholder="请选择用户标签" clearable multiple class="!w-240px">
    <el-option v-for="tag in tags" :key="tag.id" :label="tag.name" :value="tag.id" />
  </el-select>
  <el-button
    v-if="showAdd"
    v-hasPermi="['member:tag:create']"
    type="primary"
    class="ml-2"
    link
    @click="handleForm()"
  >
    新增标签
  </el-button>

  <!-- 表单弹窗 -->
  <TagForm ref="formRef" @success="loadTagOptions" />
</template>
