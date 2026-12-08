<template>
  <doc-alert title="AI 手册" url="https://doc.iocoder.cn/ai/build/" />
  <doc-alert title="AI 模型" url="https://doc.iocoder.cn/ai/model-config/" />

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
              <el-button @click="resetQuery">
                <Icon icon="ep:refresh" class="mr-5px" /> 重置
              </el-button>
              <el-button
                type="primary"
                plain
                :disabled="!isSelectedProviderEnabled"
                @click="openForm('create')"
                v-hasPermi="['ai1:model:create']"
              >
                <Icon icon="ep:plus" class="mr-5px" /> 新增模型
              </el-button>
              <el-button
                v-if="checkPermi(['ai1:model:create']) && checkPermi(['ai1:model-provider:update'])"
                type="success"
                plain
                @click="openImport"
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
                <dict-tag :type="DICT_TYPE.AI_MODEL_TYPE" :value="scope.row.type" />
              </template>
            </el-table-column>
            <el-table-column label="状态" align="center" prop="status" min-width="80">
              <template #default="scope">
                <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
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
                  @click="openForm('update', scope.row.id)"
                  v-hasPermi="['ai1:model:update']"
                >
                  编辑
                </el-button>
                <el-button
                  link
                  type="primary"
                  :loading="testingId === scope.row.id"
                  :disabled="!isSelectedProviderEnabled"
                  @click="handleTest(scope.row)"
                  v-hasPermi="['ai1:model:update']"
                >
                  验证
                </el-button>
                <el-button
                  link
                  type="danger"
                  @click="handleDelete(scope.row.id)"
                  v-hasPermi="['ai1:model:delete']"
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
            @pagination="getList"
          />
        </ContentWrap>
      </template>
    </el-col>
  </el-row>

  <!-- 表单弹窗：模型添加/修改 -->
  <ModelForm ref="formRef" @success="getList" />
  <!-- 远程模型导入弹窗 -->
  <ModelImportForm ref="importFormRef" @success="getList" />
</template>

<script setup lang="ts">
import type { AiModelRespVO } from '@/api/ai1/model'
import { deleteModel, getModelPage, testModel } from '@/api/ai1/model'
import ModelForm from './modules/model-form.vue'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { checkPermi } from '@/utils/permission'
import type { AiModelProviderRespVO } from '@/api/ai1/model/provider'
import ProviderList from './modules/provider-list.vue'
import ModelImportForm from './modules/model-import-form.vue'

/** API 模型列表：左侧模型供应商，右侧选中供应商下的模型 */
defineOptions({ name: 'AiModel' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

// ========== 左侧：模型供应商 ==========

const providerLoading = ref(true) // 供应商列表的加载中
const selectedProvider = ref<AiModelProviderRespVO>() // 选中的供应商
const isSelectedProviderEnabled = computed(
  () => selectedProvider.value?.status === CommonStatusEnum.ENABLE
)

/** 选中的供应商变化或其数据已更新：回到第一页，刷新模型列表 */
const handleProviderChange = (provider?: AiModelProviderRespVO) => {
  selectedProvider.value = provider
  handleQuery()
}

// ========== 右侧：模型列表 ==========

const loading = ref(false) // 列表的加载中
const list = ref<AiModelRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  model: undefined,
  type: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询列表：按选中的供应商分页 */
const getList = async () => {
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

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 添加/修改操作：新增时带上选中的供应商 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id, {
    providerId: selectedProvider.value?.id,
    platform: selectedProvider.value?.platform
  })
}

/** 从选中的供应商导入远程模型 */
const importFormRef = ref()
const openImport = () => {
  importFormRef.value.open(selectedProvider.value?.id)
}

/** 验证按钮操作：按类型实际调用一次，展示根因 */
const testingId = ref<number>()
const handleTest = async (row: AiModelRespVO) => {
  testingId.value = row.id
  try {
    const result = await testModel(row.id!)
    const detail = `${result.message}${result.elapsedMs !== undefined ? `（${result.elapsedMs}ms）` : ''}`
    if (result.success) {
      message.success(detail)
    } else {
      message.alertError(detail)
    }
  } finally {
    testingId.value = undefined
  }
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await deleteModel(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}
</script>
