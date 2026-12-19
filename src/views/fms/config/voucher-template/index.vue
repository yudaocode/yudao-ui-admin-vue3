<!-- 凭证模板列表页 -->
<script lang="ts" setup>
import type { FmsVoucherTemplateRespVO } from '@/api/fms/config/voucher-template'
import type { FmsVoucherTemplateCategoryRespVO } from '@/api/fms/config/voucher-template-category'
import type { TableInstance } from 'element-plus'

import { deleteVoucherTemplate, getVoucherTemplateList } from '@/api/fms/config/voucher-template'
import {
  deleteVoucherTemplateCategory,
  getSimpleVoucherTemplateCategoryList
} from '@/api/fms/config/voucher-template-category'
import { useFmsStore } from '@/views/fms/store/fms'

import FmsVoucherTemplateCategoryForm from './modules/category-form.vue'

defineOptions({ name: 'FmsVoucherTemplate' })

const { t } = useI18n()
const message = useMessage()
const router = useRouter()
const fmsStore = useFmsStore()

const loading = ref(true)
const templates = ref<FmsVoucherTemplateRespVO[]>([]) // 凭证模板列表
const categories = ref<FmsVoucherTemplateCategoryRespVO[]>([]) // 凭证模板分类列表
const currentCategory = ref<FmsVoucherTemplateCategoryRespVO>() // 当前凭证模板分类
const categoryTableRef = ref<TableInstance>()
const categoryFormRef = ref<InstanceType<typeof FmsVoucherTemplateCategoryForm>>()

const accountSetId = computed(() => fmsStore.getAccountSetId)
const currentTemplates = computed(() =>
  templates.value.filter((item) => item.categoryId === currentCategory.value?.id)
) // 当前分类的凭证模板列表

/** 刷新列表 */
async function handleRefresh() {
  if (!accountSetId.value) {
    templates.value = []
    categories.value = []
    currentCategory.value = undefined
    loading.value = false
    return
  }
  loading.value = true
  try {
    ;[templates.value, categories.value] = await Promise.all([
      getVoucherTemplateList(accountSetId.value),
      getSimpleVoucherTemplateCategoryList(accountSetId.value)
    ])
    currentCategory.value =
      categories.value.find((item) => item.id === currentCategory.value?.id) || categories.value[0]
    // 等待表格渲染完成后，再设置当前凭证模板分类
    await nextTick()
    categoryTableRef.value?.setCurrentRow(currentCategory.value)
  } finally {
    loading.value = false
  }
}

/** 统计分类下的模板数 */
function getCategoryTemplateCount(categoryId?: number) {
  return templates.value.filter((item) => item.categoryId === categoryId).length
}

/** 切换凭证模板分类 */
function handleCategoryChange(row: FmsVoucherTemplateCategoryRespVO) {
  currentCategory.value = row
}

/** 新增或编辑模板分类 */
function handleCategoryForm(row?: FmsVoucherTemplateCategoryRespVO) {
  if (!accountSetId.value) {
    return
  }
  categoryFormRef.value?.open(row ? 'update' : 'create', accountSetId.value, row)
}

/** 删除模板分类 */
async function handleDeleteCategory(row: FmsVoucherTemplateCategoryRespVO) {
  if (!accountSetId.value) {
    return
  }
  try {
    await message.delConfirm(`确认删除凭证模板分类“${row.name}”吗？`)
    // 发起删除
    await deleteVoucherTemplateCategory(accountSetId.value, row.id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 编辑凭证模板 */
function handleEditTemplate(row: FmsVoucherTemplateRespVO) {
  router.push({ name: 'FmsVoucherTemplateEdit', query: { templateId: row.id } })
}

/** 删除凭证模板 */
async function handleDeleteTemplate(row: FmsVoucherTemplateRespVO) {
  if (!accountSetId.value) {
    return
  }
  try {
    await message.delConfirm(`确认删除凭证模板“${row.name}”吗？`)
    // 发起删除
    await deleteVoucherTemplate(accountSetId.value, row.id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

watch(accountSetId, handleRefresh, { immediate: true })
onActivated(handleRefresh)
</script>

<template>
  <doc-alert
    title="【设置】凭证字、常用摘要、凭证模板"
    url="https://doc.iocoder.cn/fms/config/voucher/"
  />
  <div class="grid grid-cols-[320px_minmax(0,1fr)] gap-16px">
    <!-- 凭证模板分类 -->
    <ContentWrap>
      <div class="mb-16px flex items-center justify-between">
        <span class="text-16px font-bold">凭证模板分类</span>
        <el-button
          v-hasPermi="['fms:config:voucher-template-category:create']"
          plain
          type="primary"
          @click="handleCategoryForm()"
          v-if="fmsStore.isAccountSetWritable"
        >
          <Icon class="mr-5px" icon="ep:plus" /> 新增
        </el-button>
      </div>
      <el-table
        ref="categoryTableRef"
        v-loading="loading"
        :data="categories"
        :show-header="false"
        highlight-current-row
        row-key="id"
        @row-click="handleCategoryChange"
      >
        <el-table-column min-width="230">
          <template #default="scope">
            <div class="flex items-center justify-between">
              <div class="min-w-0 flex items-center">
                <span class="truncate">{{ scope.row.name }}</span>
                <el-tag class="ml-6px" size="small">
                  {{ getCategoryTemplateCount(scope.row.id) }}
                </el-tag>
              </div>
              <div class="ml-4px flex shrink-0">
                <el-tooltip content="编辑" placement="top">
                  <el-button
                    v-hasPermi="['fms:config:voucher-template-category:update']"
                    link
                    type="primary"
                    @click.stop="handleCategoryForm(scope.row)"
                    v-if="fmsStore.isAccountSetWritable"
                  >
                    <Icon icon="ep:edit" />
                  </el-button>
                </el-tooltip>
                <el-tooltip content="删除" placement="top">
                  <el-button
                    v-hasPermi="['fms:config:voucher-template-category:delete']"
                    link
                    type="danger"
                    @click.stop="handleDeleteCategory(scope.row)"
                    v-if="fmsStore.isAccountSetWritable"
                  >
                    <Icon icon="ep:delete" />
                  </el-button>
                </el-tooltip>
              </div>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </ContentWrap>

    <!-- 凭证模板 -->
    <ContentWrap class="min-w-0">
      <div class="mb-16px text-16px font-bold">凭证模板</div>
      <el-table
        v-loading="loading"
        :data="currentTemplates"
        :empty-text="currentCategory ? '暂无凭证模板' : '请选择凭证模板分类'"
        :show-overflow-tooltip="true"
        stripe
      >
        <el-table-column label="模板名称" prop="name" min-width="260" />
        <el-table-column label="分录数" align="center" width="100">
          <template #default="scope">{{ scope.row.entries.length }}</template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="120">
          <template #default="scope">
            <el-button
              v-hasPermi="['fms:config:voucher-template:update']"
              link
              type="primary"
              @click="handleEditTemplate(scope.row)"
              v-if="fmsStore.isAccountSetWritable"
            >
              编辑
            </el-button>
            <el-button
              v-hasPermi="['fms:config:voucher-template:delete']"
              link
              type="danger"
              @click="handleDeleteTemplate(scope.row)"
              v-if="fmsStore.isAccountSetWritable"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </ContentWrap>
  </div>

  <!-- 模板分类表单弹窗：添加/修改 -->
  <FmsVoucherTemplateCategoryForm ref="categoryFormRef" @success="handleRefresh" />
</template>
