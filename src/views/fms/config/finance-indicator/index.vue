<!-- 财务指标列表页 -->
<script lang="ts" setup>
import type { FmsFinanceIndicatorRespVO } from '@/api/fms/config/finance-indicator'

import { deleteFinanceIndicator, getFinanceIndicatorList } from '@/api/fms/config/finance-indicator'
import { DICT_TYPE } from '@/utils/constants'
import { useFmsStore } from '@/views/fms/store/fms'

import FmsFinanceIndicatorForm from './modules/form.vue'

defineOptions({ name: 'FmsFinanceIndicator' })

const message = useMessage()
const { t } = useI18n()
const fmsStore = useFmsStore()

const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(true)
const list = ref<FmsFinanceIndicatorRespVO[]>([])
const formRef = ref<InstanceType<typeof FmsFinanceIndicatorForm>>()

/** 刷新列表 */
async function handleRefresh() {
  if (!accountSetId.value) {
    list.value = []
    loading.value = false
    return
  }
  loading.value = true
  try {
    list.value = await getFinanceIndicatorList(accountSetId.value)
  } finally {
    loading.value = false
  }
}

/** 新增或编辑财务指标 */
function handleForm(id?: number) {
  if (!accountSetId.value) {
    return
  }
  formRef.value?.open(accountSetId.value, id)
}

/** 删除财务指标 */
async function handleDelete(row: FmsFinanceIndicatorRespVO) {
  if (!accountSetId.value) {
    return
  }
  try {
    await message.confirm(`是否确认删除财务指标“${row.name}”？`)
  } catch {
    return
  }
  // 发起删除
  await deleteFinanceIndicator(accountSetId.value, row.id!)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

watch(accountSetId, handleRefresh)

// TODO DONE @AI：取数报表类型接入 fms_finance_indicator_type 数据字典，统一列表名称和颜色。

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【设置】账套管理、财务参数、财务指标"
    url="https://doc.iocoder.cn/fms/config/account-set/"
  />
  <!-- 操作工作栏 -->
  <ContentWrap>
    <ElForm class="-mb-15px" :inline="true">
      <ElFormItem>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['fms:config:finance-indicator:create']"
          v-if="fmsStore.isAccountSetWritable"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" stripe>
      <ElTableColumn label="名称" prop="name" min-width="160" />
      <ElTableColumn label="编码" prop="code" min-width="140" />
      <ElTableColumn label="取数报表" align="center" width="140">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.FMS_FINANCE_INDICATOR_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="公式" prop="formula" min-width="280" show-overflow-tooltip />
      <ElTableColumn label="排序" prop="sort" width="90" />
      <ElTableColumn label="状态" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" fixed="right" width="160">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['fms:config:finance-indicator:update']"
            v-if="fmsStore.isAccountSetWritable"
          >
            <Icon icon="ep:edit" />编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['fms:config:finance-indicator:delete']"
            v-if="fmsStore.isAccountSetWritable"
          >
            <Icon icon="ep:delete" />删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 添加或修改财务指标对话框 -->
  <FmsFinanceIndicatorForm ref="formRef" @success="handleRefresh" />
</template>
