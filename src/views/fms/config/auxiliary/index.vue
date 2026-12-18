<!-- 辅助核算列表页 -->
<script lang="ts" setup>
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'
import type { TableInstance } from 'element-plus'

import { deleteAuxiliaryType, getAuxiliaryTypeList } from '@/api/fms/config/auxiliary/type'
import { parseId } from '@/utils'
import { useFmsStore } from '@/views/fms/store/fms'

import FmsAuxiliaryItemPanel from './modules/item-panel.vue'
import FmsAuxiliaryTypeForm from './modules/type-form.vue'

defineOptions({ name: 'FmsAuxiliary' })

const message = useMessage()
const { t } = useI18n()
const route = useRoute()
const fmsStore = useFmsStore()

const loading = ref(true)
const list = ref<FmsAuxiliaryTypeRespVO[]>([])
const currentAuxiliaryType = ref<FmsAuxiliaryTypeRespVO>()
const typeTableRef = ref<TableInstance>()
const formRef = ref<InstanceType<typeof FmsAuxiliaryTypeForm>>()

const accountSetId = computed(() => fmsStore.getAccountSetId)

/** 刷新列表 */
async function handleRefresh() {
  if (!accountSetId.value) {
    list.value = []
    currentAuxiliaryType.value = undefined
    loading.value = false
    return
  }
  loading.value = true
  try {
    list.value = await getAuxiliaryTypeList(accountSetId.value)
    const routeAuxiliaryTypeId = parseId(route.query.auxiliaryTypeId)
    currentAuxiliaryType.value =
      list.value.find((item) => item.id === currentAuxiliaryType.value?.id) ||
      list.value.find((item) => item.id === routeAuxiliaryTypeId) ||
      list.value[0]
    // 等待表格渲染完成后，再设置当前辅助核算类别
    await nextTick()
    typeTableRef.value?.setCurrentRow(currentAuxiliaryType.value)
  } finally {
    loading.value = false
  }
}

/** 切换辅助核算类别 */
function handleTypeChange(row: FmsAuxiliaryTypeRespVO) {
  currentAuxiliaryType.value = row
}

/** 新增或编辑辅助核算类别 */
function handleForm(row?: FmsAuxiliaryTypeRespVO) {
  formRef.value?.open(row)
}

/** 删除辅助核算类别 */
async function handleDelete(item: FmsAuxiliaryTypeRespVO) {
  if (!accountSetId.value) {
    return
  }
  try {
    await message.delConfirm(`确认删除辅助核算类别“${item.name}”吗？`)
    await deleteAuxiliaryType(accountSetId.value, item.id)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

/** 初始化并监听账套切换 */
watch(
  accountSetId,
  async () => {
    // 先清空旧账套的类别，避免子组件使用新账套编号查询旧类别
    list.value = []
    currentAuxiliaryType.value = undefined
    await handleRefresh()
  },
  { immediate: true }
)
</script>

<template>
  <doc-alert
    title="【设置】币别、科目、辅助核算、初始余额"
    url="https://doc.iocoder.cn/fms/config/accounting/"
  />
  <div class="grid grid-cols-[260px_minmax(0,1fr)] gap-16px">
    <!-- 核算类别 -->
    <ContentWrap>
      <div class="mb-16px flex items-center justify-between">
        <span class="text-16px font-bold">核算类别</span>
        <el-button
          v-hasPermi="['fms:config:auxiliary:create']"
          plain
          type="primary"
          @click="handleForm()"
          v-if="fmsStore.isAccountSetWritable"
        >
          <Icon class="mr-5px" icon="ep:plus" /> 新增
        </el-button>
      </div>
      <el-table
        ref="typeTableRef"
        v-loading="loading"
        :data="list"
        :show-header="false"
        highlight-current-row
        row-key="id"
        @row-click="handleTypeChange"
      >
        <el-table-column min-width="170">
          <template #default="scope">
            <div class="flex items-center justify-between">
              <div class="min-w-0 flex items-center">
                <span class="truncate">{{ scope.row.name }}</span>
                <el-tag v-if="!scope.row.systemPreset" class="ml-6px" size="small"> 自定义 </el-tag>
              </div>
              <div v-if="!scope.row.systemPreset" class="ml-4px flex shrink-0">
                <el-tooltip content="编辑" placement="top">
                  <el-button
                    v-hasPermi="['fms:config:auxiliary:update']"
                    link
                    type="primary"
                    @click.stop="handleForm(scope.row)"
                    v-if="fmsStore.isAccountSetWritable"
                  >
                    <Icon icon="ep:edit" />
                  </el-button>
                </el-tooltip>
                <el-tooltip content="删除" placement="top">
                  <el-button
                    v-hasPermi="['fms:config:auxiliary:delete']"
                    link
                    type="danger"
                    @click.stop="handleDelete(scope.row)"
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

    <!-- 核算项目 -->
    <ContentWrap class="min-w-0">
      <FmsAuxiliaryItemPanel
        :account-set-id="accountSetId"
        :auxiliary-type="currentAuxiliaryType"
      />
    </ContentWrap>
  </div>

  <!-- 类别表单弹窗：添加/修改 -->
  <FmsAuxiliaryTypeForm ref="formRef" @success="handleRefresh" />
</template>
