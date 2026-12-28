<!-- 左侧的题库树，用于筛选右侧列表 -->
<script lang="ts" setup>
import type { TreeInstance } from 'element-plus'

import type { ExamBankRespVO } from '@/api/exam/bank'

import { getSimpleBankList } from '@/api/exam/bank'

defineOptions({ name: 'ExamBankTree' })

const emit = defineEmits<{
  change: [bankId: number | undefined, bank: ExamBankRespVO | undefined]
}>()

const modelValue = defineModel<number>() // 选中的题库编号；为空表示全部题库
const bank = defineModel<ExamBankRespVO>('bank') // 选中的题库，由组件按编号回填，供父组件判断是否启用

const treeRef = ref<TreeInstance>()
const bankList = ref<ExamBankRespVO[]>([])
const treeData = computed(() => [{ id: 0, name: '全部题库', children: bankList.value }])
const filterText = ref('')

/** 按名称过滤 */
function filterNode(name: string, data: Recordable) {
  return !name || data.name.includes(name)
}

/** 选中题库；0 表示全部 */
function handleNodeClick(data: Recordable) {
  const bankId = data.id || undefined
  modelValue.value = bankId
  bank.value = bankList.value.find((item) => item.id === bankId)
  emit('change', bankId, bank.value)
}

/** 按选中的编号高亮节点，并回填完整的题库 */
async function syncCurrent() {
  bank.value = bankList.value.find((item) => item.id === modelValue.value)
  await nextTick()
  treeRef.value?.setCurrentKey(modelValue.value ?? 0)
}

watch(filterText, (value) => treeRef.value?.filter(value))

/** 父组件切换题库时（如从题库页跳转进来），同步高亮的节点 */
watch(modelValue, syncCurrent)

/** 初始化；包含停用的题库，保证可以筛选停用题库下的试题 */
onMounted(async () => {
  bankList.value = await getSimpleBankList()
  await syncCurrent()
})
</script>

<template>
  <div>
    <ElInput v-model="filterText" class="mb-10px" clearable placeholder="请输入题库名称">
      <template #prefix>
        <Icon icon="ep:search" />
      </template>
    </ElInput>
    <ElTree
      ref="treeRef"
      :data="treeData"
      :expand-on-click-node="false"
      :filter-node-method="filterNode"
      :props="{ label: 'name', children: 'children' }"
      default-expand-all
      highlight-current
      node-key="id"
      @node-click="handleNodeClick"
    />
  </div>
</template>
