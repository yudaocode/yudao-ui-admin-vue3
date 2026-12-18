<!-- 模型列表页：左侧模型供应商，右侧选中供应商下的模型 -->
<script setup lang="ts">
import type { AiModelRespVO } from '@/api/ai/model'
import type { AiModelProviderRespVO } from '@/api/ai/model/provider'
import type { FormInstance } from 'element-plus'

import { deleteModel, getModelPage, testModel } from '@/api/ai/model'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { formatMsDuration } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

import ModelForm from './modules/model-form.vue'
import ModelImportForm from './modules/model-import-form.vue'
import ProviderList from './modules/provider-list.vue'

defineOptions({ name: 'AiModel' })

const message = useMessage()
const { t } = useI18n()

// ========== 左侧：模型供应商 ==========

const providerLoading = ref(true)
const selectedProvider = ref<AiModelProviderRespVO>()
const isSelectedProviderEnabled = computed(
  () => selectedProvider.value?.status === CommonStatusEnum.ENABLE
)

/** 选中的供应商变化或其数据已更新：回到第一页，刷新模型列表 */
function handleProviderChange(provider?: AiModelProviderRespVO) {
  selectedProvider.value = provider
  handleQuery()
}

// ========== 右侧：模型列表 ==========

const loading = ref(false)
const list = ref<AiModelRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  model: undefined,
  type: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof ModelForm>>()
const importFormRef = ref<InstanceType<typeof ModelImportForm>>()
const testingId = ref<number>()

/** 刷新列表：按选中的供应商分页 */
async function handleRefresh() {
  const providerId = selectedProvider.value?.id
  if (!providerId) {
    list.value = []
    total.value = 0
    loading.value = false
    return
  }
  loading.value = true
  try {
    const data = await getModelPage({ ...queryParams, providerId })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑模型：新增时带上选中的供应商 */
function handleForm(id?: number) {
  formRef.value?.open(id, {
    providerId: selectedProvider.value?.id,
    platform: selectedProvider.value?.platform
  })
}

/** 删除模型 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteModel(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 从选中的供应商导入远程模型 */
function handleImport() {
  const providerId = selectedProvider.value?.id
  if (!providerId) {
    return
  }
  importFormRef.value?.open(providerId)
}

/** 验证模型：按类型实际调用一次，展示根因 */
async function handleTest(row: AiModelRespVO) {
  testingId.value = row.id
  try {
    const result = await testModel(row.id!)
    const elapsed = formatMsDuration(result.elapsedMs)
    const detail = `${result.message}${elapsed ? `（${elapsed}）` : ''}`
    if (result.success) {
      message.success(detail)
    } else {
      message.alertError(detail)
    }
  } finally {
    testingId.value = undefined
  }
}
</script>

<template>
  <DocAlert title="AI 手册" url="https://doc.iocoder.cn/ai/build/" />
  <DocAlert title="AI 模型" url="https://doc.iocoder.cn/ai/model-config/" />

  <el-row :gutter="20">
    <!-- 左侧：模型供应商 -->
    <el-col :xs="24" :sm="24" :md="8" :lg="6" :xl="5">
      <ProviderList v-model:loading="providerLoading" @change="handleProviderChange" />
    </el-col>

    <!-- 右侧：选中供应商下的模型 -->
    <el-col :xs="24" :sm="24" :md="16" :lg="18" :xl="19">
      <ContentWrap v-if="!selectedProvider">
        <el-empty
          v-loading="providerLoading"
          :description="providerLoading ? '模型供应商加载中' : '请先在左侧新增或选择模型供应商'"
        />
      </ContentWrap>
      <template v-else>
        <ContentWrap>
          <div class="mb-15px text-16px font-700">模型列表</div>
          <!-- 搜索工作栏 -->
          <el-form
            class="-mb-15px"
            :model="queryParams"
            ref="queryFormRef"
            :inline="true"
            label-width="68px"
          >
            <el-form-item label="模型名字" prop="name">
              <el-input
                v-model="queryParams.name"
                placeholder="请输入模型名字"
                clearable
                @keyup.enter="handleQuery"
                class="!w-240px"
              />
            </el-form-item>
            <el-form-item label="模型标识" prop="model">
              <el-input
                v-model="queryParams.model"
                placeholder="请输入模型标识"
                clearable
                @keyup.enter="handleQuery"
                class="!w-240px"
              />
            </el-form-item>
            <el-form-item label="模型类型" prop="type">
              <el-select
                v-model="queryParams.type"
                placeholder="全部类型"
                clearable
                class="!w-240px"
              >
                <el-option
                  v-for="dict in getIntDictOptions(DICT_TYPE.AI_MODEL_TYPE)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button @click="handleQuery">
                <Icon icon="ep:search" class="mr-5px" /> 搜索
              </el-button>
              <el-button @click="handleReset">
                <Icon icon="ep:refresh" class="mr-5px" /> 重置
              </el-button>
              <el-button
                type="primary"
                plain
                :disabled="!isSelectedProviderEnabled"
                @click="handleForm()"
                v-hasPermi="['ai:model:create']"
              >
                <Icon icon="ep:plus" class="mr-5px" /> 新增模型
              </el-button>
              <el-button
                v-if="checkPermi(['ai:model:create']) && checkPermi(['ai:model-provider:update'])"
                type="success"
                plain
                @click="handleImport"
              >
                <Icon icon="ep:download" class="mr-5px" /> 从供应商导入
              </el-button>
            </el-form-item>
          </el-form>
        </ContentWrap>

        <!-- 列表 -->
        <ContentWrap>
          <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
            <el-table-column label="图标" align="center" prop="iconUrl" width="70">
              <template #default="scope">
                <el-avatar
                  :size="28"
                  shape="square"
                  fit="contain"
                  :src="scope.row.iconUrl || undefined"
                  class="!bg-white !text-[var(--el-color-primary)] border border-solid border-[var(--el-border-color-lighter)] [&_img]:box-border [&_img]:p-[12%]"
                >
                  <Icon icon="ep:cpu" />
                </el-avatar>
              </template>
            </el-table-column>
            <el-table-column label="模型名字" align="center" prop="name" min-width="160" />
            <el-table-column label="模型标识" align="center" prop="model" min-width="180" />
            <el-table-column label="模型类型" align="center" prop="type" min-width="100">
              <template #default="scope">
                <DictTag :type="DICT_TYPE.AI_MODEL_TYPE" :value="scope.row.type" />
              </template>
            </el-table-column>
            <el-table-column label="状态" align="center" prop="status" min-width="80">
              <template #default="scope">
                <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
              </template>
            </el-table-column>
            <el-table-column label="排序" align="center" prop="sort" min-width="80" />
            <el-table-column label="温度参数" align="center" prop="temperature" min-width="80" />
            <el-table-column
              label="上下文窗口"
              align="center"
              prop="contextTokens"
              min-width="120"
            />
            <el-table-column
              label="输出 Token 上限"
              align="center"
              prop="maxOutputTokens"
              min-width="140"
            />
            <el-table-column label="操作" align="right" width="180" fixed="right">
              <template #default="scope">
                <el-button
                  link
                  type="primary"
                  @click="handleForm(scope.row.id)"
                  v-hasPermi="['ai:model:update']"
                >
                  编辑
                </el-button>
                <el-button
                  link
                  type="primary"
                  :loading="testingId === scope.row.id"
                  :disabled="!isSelectedProviderEnabled"
                  @click="handleTest(scope.row)"
                  v-hasPermi="['ai:model:update']"
                >
                  验证
                </el-button>
                <el-button
                  link
                  type="danger"
                  @click="handleDelete(scope.row.id)"
                  v-hasPermi="['ai:model:delete']"
                >
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <!-- 分页 -->
          <Pagination
            :total="total"
            v-model:page="queryParams.pageNo"
            v-model:limit="queryParams.pageSize"
            @pagination="handleRefresh"
          />
        </ContentWrap>
      </template>
    </el-col>
  </el-row>

  <!-- 表单弹窗：新增或编辑模型 -->
  <ModelForm ref="formRef" @success="handleRefresh" />
  <!-- 远程模型导入弹窗 -->
  <ModelImportForm ref="importFormRef" @success="handleRefresh" />
</template>
