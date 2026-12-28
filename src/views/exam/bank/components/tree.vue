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
const filterText = ref('')

/** 按名称过滤 */
function filterNode(name: string, data: Recordable) {
  return !name || data.name.includes(name)
}

/** 选中题库；再次点击已选中的题库时取消选中，回到查询全部 */
function handleNodeClick(data: Recordable) {
  if (modelValue.value === data.id) {
    modelValue.value = undefined
    bank.value = undefined
    treeRef.value?.setCurrentKey(undefined)
    emit('change', undefined, undefined)
  } else {
    modelValue.value = data.id
    bank.value = bankList.value.find((item) => item.id === data.id)
    emit('change', data.id, bank.value)
  }
}

/** 按选中的编号高亮节点，并回填完整的题库；编号为空时不高亮 */
async function syncCurrent() {
  bank.value = bankList.value.find((item) => item.id === modelValue.value)
  await nextTick()
  treeRef.value?.setCurrentKey(modelValue.value)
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
      :data="bankList"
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
