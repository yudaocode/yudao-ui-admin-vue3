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
const { t } = useI18n()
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
  } catch {
    return
  }
  await deleteVoucherTemplate(accountSetId.value, row.id)
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="凭证模板库" width="680px">
    <ElForm inline>
      <ElFormItem label="模板分类">
        <ElSelect v-model="categoryId" clearable placeholder="全部分类" class="!w-200px">
          <ElOption
            v-for="item in categories"
            :key="item.id"
            :label="item.name"
            :value="item.id!"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
    <ElTable
      v-loading="loading"
      :data="filteredList"
      border
      stripe
      highlight-current-row
      @row-dblclick="selectTemplate"
    >
      <ElTableColumn label="分类" prop="categoryName" min-width="180" />
      <ElTableColumn label="模板名称" prop="name" min-width="260" />
      <ElTableColumn label="分录数" align="center" width="90">
        <template #default="scope">{{ scope.row.entries.length }}</template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="130">
        <template #default="scope">
          <ElButton link type="primary" @click="selectTemplate(scope.row)">套用</ElButton>
          <ElButton
            v-hasPermi="['fms:config:voucher-template:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-if="fmsStore.isAccountSetWritable"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <div class="mt-10px text-12px text-[var(--el-text-color-secondary)]">
      双击模板可直接套用到当前凭证
    </div>
  </Dialog>
</template>
