<!-- 币别列表页 -->
<script lang="ts" setup>
import type { FmsCurrencyRespVO } from '@/api/fms/config/currency'

import { deleteCurrency, getCurrencyList } from '@/api/fms/config/currency'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { useFmsStore } from '@/views/fms/store/fms'
import { formatExchangeRate } from '@/views/fms/utils/format'

import FmsCurrencyForm from './modules/form.vue'

defineOptions({ name: 'FmsCurrency' })

const message = useMessage()
const { t } = useI18n()
const fmsStore = useFmsStore()

const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(true)
const list = ref<FmsCurrencyRespVO[]>([])
const formRef = ref<InstanceType<typeof FmsCurrencyForm>>()

/** 刷新列表 */
async function handleRefresh() {
  if (!accountSetId.value) {
    list.value = []
    loading.value = false
    return
  }
  loading.value = true
  try {
    list.value = await getCurrencyList(accountSetId.value)
  } finally {
    loading.value = false
  }
}

/** 新增或编辑币别 */
function handleForm(type: string, row?: FmsCurrencyRespVO) {
  if (!accountSetId.value) return
  formRef.value?.open(type, accountSetId.value, row)
}

/** 删除币别 */
async function handleDelete(row: FmsCurrencyRespVO) {
  if (!accountSetId.value) return
  try {
    await message.confirm(`是否确认删除币别“${row.name}”？`)
    // 发起删除
    await deleteCurrency(accountSetId.value, row.id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

watch(accountSetId, () => handleRefresh())

/** 初始化 */
onMounted(() => {
  handleRefresh()
})
</script>

<template>
  <doc-alert
    title="【设置】币别、科目、辅助核算、初始余额"
    url="https://doc.iocoder.cn/fms/config/accounting/"
  />
  <!-- 操作工作栏 -->
  <ContentWrap>
    <el-form class="-mb-15px" :inline="true">
      <el-form-item>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['fms:config:currency:create']"
          v-if="fmsStore.isAccountSetWritable"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true" stripe>
      <el-table-column label="币别编码" prop="code" min-width="160" />
      <el-table-column label="币别名称" prop="name" min-width="220" />
      <el-table-column label="汇率" align="right" min-width="180">
        <template #default="scope">
          {{ formatExchangeRate(scope.row.exchangeRate) }}
        </template>
      </el-table-column>
      <el-table-column label="本位币" align="center" width="130">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.standard" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column label="操作" align="center" width="160">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row)"
            v-hasPermi="['fms:config:currency:update']"
            v-if="fmsStore.isAccountSetWritable"
          >
            <Icon icon="ep:edit" />编辑
          </el-button>
          <el-button
            v-if="fmsStore.isAccountSetWritable && !scope.row.standard"
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['fms:config:currency:delete']"
          >
            <Icon icon="ep:delete" />删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <FmsCurrencyForm ref="formRef" @success="handleRefresh" />
</template>
