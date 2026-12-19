<script lang="ts" setup>
import type { FmsVoucherTemplateRespVO } from '@/api/fms/config/voucher-template'
import type { FmsVoucherTemplateCategoryRespVO } from '@/api/fms/config/voucher-template-category'

import {
  deleteVoucherTemplate,
  getSimpleVoucherTemplateList
} from '@/api/fms/config/voucher-template'
import { getSimpleVoucherTemplateCategoryList } from '@/api/fms/config/voucher-template-category'
import { useFmsStore } from '@/views/fms/store/fms'

defineOptions({ name: 'FmsVoucherTemplateSelect' })

const emit = defineEmits<{ select: [template: FmsVoucherTemplateRespVO] }>()
const message = useMessage()
const fmsStore = useFmsStore()

const dialogVisible = ref(false)
const loading = ref(false)
const accountSetId = ref<number>()
const categoryId = ref<number>() // 模板分类编号
const categories = ref<FmsVoucherTemplateCategoryRespVO[]>([]) // 模板分类列表
const list = ref<FmsVoucherTemplateRespVO[]>([])
const filteredList = computed(() =>
  categoryId.value ? list.value.filter((item) => item.categoryId === categoryId.value) : list.value
)

/** 打开弹窗 */
async function open(id: number) {
  accountSetId.value = id
  categoryId.value = undefined
  dialogVisible.value = true
  await handleRefresh()
}

/** 刷新凭证模板和分类列表 */
async function handleRefresh() {
  if (!accountSetId.value) {
    return
  }
  loading.value = true
  try {
    ;[categories.value, list.value] = await Promise.all([
      getSimpleVoucherTemplateCategoryList(accountSetId.value),
      getSimpleVoucherTemplateList(accountSetId.value)
    ])
  } finally {
    loading.value = false
  }
}

/** 套用凭证模板 */
function selectTemplate(row: FmsVoucherTemplateRespVO) {
  emit('select', row)
  dialogVisible.value = false
}

/** 删除凭证模板 */
async function handleDelete(row: FmsVoucherTemplateRespVO) {
  if (!accountSetId.value) {
    return
  }
  try {
    await message.delConfirm(`确认删除凭证模板“${row.name}”吗？`)
    await deleteVoucherTemplate(accountSetId.value, row.id)
    message.success('删除成功')
    await handleRefresh()
  } catch {}
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="凭证模板库" width="680px">
    <el-form inline>
      <el-form-item label="模板分类">
        <el-select v-model="categoryId" clearable placeholder="全部分类" class="!w-200px">
          <el-option
            v-for="item in categories"
            :key="item.id"
            :label="item.name"
            :value="item.id!"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="filteredList"
      border
      stripe
      highlight-current-row
      @row-dblclick="selectTemplate"
    >
      <el-table-column label="分类" prop="categoryName" min-width="180" />
      <el-table-column label="模板名称" prop="name" min-width="260" />
      <el-table-column label="分录数" align="center" width="90">
        <template #default="scope">{{ scope.row.entries.length }}</template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="130">
        <template #default="scope">
          <el-button link type="primary" @click="selectTemplate(scope.row)">套用</el-button>
          <el-button
            v-hasPermi="['fms:config:voucher-template:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-if="fmsStore.isAccountSetWritable"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <div class="mt-10px text-12px text-[var(--el-text-color-secondary)]">
      双击模板可直接套用到当前凭证
    </div>
  </Dialog>
</template>
