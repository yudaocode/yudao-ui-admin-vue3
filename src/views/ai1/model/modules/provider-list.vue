<script setup lang="ts">
import type { AiModelProviderRespVO } from '@/api/ai1/model/provider'

import { deleteModelProvider, getSimpleModelProviderList } from '@/api/ai1/model/provider'
import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'

import ProviderForm from './provider-form.vue'
import ProviderTestForm from './provider-test.vue'

/**
 * 模型供应商列表：搜索、选中，以及供应商的新增、修改、测试、删除
 *
 * 选中的供应商变化（默认选中、切换、删除后选中下一项），或供应商保存成功（平台、状态可能已变）时，触发 change
 */
defineOptions({ name: 'AiModelProviderList' })

const emit = defineEmits<{
  change: [provider?: AiModelProviderRespVO]
}>()
const loading = defineModel<boolean>('loading', { default: true })

const message = useMessage()
const { t } = useI18n()

const list = ref<AiModelProviderRespVO[]>([]) // 列表的数据，包含禁用的供应商
const keyword = ref('')
const selectedId = ref<number>()
const formRef = ref<InstanceType<typeof ProviderForm>>()
const testFormRef = ref<InstanceType<typeof ProviderTestForm>>()

const filteredList = computed(() => {
  const value = keyword.value.trim().toLowerCase()
  if (!value) {
    return list.value
  }
  return list.value.filter((item) =>
    [item.name, item.platform, getDictLabel(DICT_TYPE.AI_PLATFORM, item.platform)].some((text) =>
      text?.toLowerCase().includes(value)
    )
  )
}) // 按名称、平台过滤后的列表

/** 刷新列表：保留当前选中；选中的供应商不存在时，选中第一个 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getSimpleModelProviderList()
  } finally {
    loading.value = false
  }
  if (!list.value.some((item) => item.id === selectedId.value)) {
    selectedId.value = list.value[0]?.id
  }
}

/** 通知父组件：当前选中的供应商（最新数据） */
function emitChange() {
  emit(
    'change',
    list.value.find((item) => item.id === selectedId.value)
  )
}

/** 点击切换供应商 */
function handleSelect(id: number) {
  if (id === selectedId.value) {
    return
  }
  selectedId.value = id
  emitChange()
}

/** 新增或编辑模型供应商 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 保存成功：刷新列表；选中的供应商平台、状态可能已变，始终通知父组件 */
async function handleFormSuccess() {
  await handleRefresh()
  emitChange()
}

/** 测试模型供应商的连通性 */
function handleTest(row: AiModelProviderRespVO) {
  testFormRef.value?.open(row.id, row.name)
}

/**
 * 删除模型供应商：其下有模型时由后端拒绝删除
 *
 * 删除的是当前选中项时，选中可见列表中的下一项（没有则上一项），都没有时由父组件展示空态；否则保留当前选中
 */
async function handleDelete(row: AiModelProviderRespVO) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteModelProvider(row.id!)
    message.success(t('common.delSuccess'))
    // 刷新列表
    const oldSelectedId = selectedId.value
    if (row.id === oldSelectedId) {
      const visibleList = filteredList.value
      const index = visibleList.findIndex((item) => item.id === row.id)
      selectedId.value = (visibleList[index + 1] ?? visibleList[index - 1])?.id
    }
    await handleRefresh()
    if (selectedId.value !== oldSelectedId) {
      emitChange()
    }
  } catch {}
}

/** 初始化：默认选中第一个 */
onMounted(async () => {
  await handleRefresh()
  emitChange()
})
</script>

<template>
  <ContentWrap>
    <div class="mb-10px flex items-center justify-between">
      <span class="text-16px font-700">模型供应商</span>
      <el-button
        type="primary"
        plain
        size="small"
        @click="handleForm()"
        v-hasPermi="['ai1:model-provider:create']"
      >
        <Icon icon="ep:plus" class="mr-5px" /> 新增
      </el-button>
    </div>
    <el-input v-model="keyword" placeholder="搜索供应商" clearable class="mb-10px">
      <template #prefix><Icon icon="ep:search" /></template>
    </el-input>
    <div v-loading="loading" class="provider-list">
      <div
        v-for="item in filteredList"
        :key="item.id"
        class="provider-item"
        :class="{ 'is-active': item.id === selectedId }"
        role="button"
        tabindex="0"
        @click="handleSelect(item.id!)"
        @keydown.enter.self="handleSelect(item.id!)"
      >
        <el-avatar
          :size="36"
          shape="square"
          fit="contain"
          :src="item.avatar || undefined"
          class="flex-shrink-0 !bg-white !text-[var(--el-color-primary)] border border-solid border-[var(--el-border-color-lighter)] [&_img]:box-border [&_img]:p-[12%]"
        >
          {{ item.name?.charAt(0) }}
        </el-avatar>
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-8px">
            <span class="truncate font-500" :title="item.name">{{ item.name }}</span>
            <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </div>
          <div class="mt-4px flex items-center justify-between gap-8px">
            <span class="truncate text-12px text-[var(--el-text-color-secondary)]">
              {{ getDictLabel(DICT_TYPE.AI_PLATFORM, item.platform) || item.platform }}
            </span>
            <!-- 操作：悬停、键盘聚焦时显示；触摸设备与窄屏常显 -->
            <span class="provider-actions flex-shrink-0">
              <el-button
                link
                type="primary"
                size="small"
                @click.stop="handleForm(item.id)"
                v-hasPermi="['ai1:model-provider:update']"
              >
                编辑
              </el-button>
              <el-button
                link
                type="primary"
                size="small"
                @click.stop="handleTest(item)"
                v-hasPermi="['ai1:model-provider:update']"
              >
                测试
              </el-button>
              <el-button
                link
                type="danger"
                size="small"
                @click.stop="handleDelete(item)"
                v-hasPermi="['ai1:model-provider:delete']"
              >
                删除
              </el-button>
            </span>
          </div>
        </div>
      </div>
      <el-empty
        v-if="!loading && filteredList.length === 0"
        :image-size="80"
        :description="list.length === 0 ? '暂无模型供应商' : '没有匹配的供应商'"
      />
    </div>
    <div class="mt-10px text-12px text-[var(--el-text-color-secondary)]">
      共 {{ list.length }} 条
    </div>
  </ContentWrap>

  <!-- 表单弹窗：新增或编辑模型供应商 -->
  <ProviderForm ref="formRef" @success="handleFormSuccess" />
  <!-- 供应商连通测试结果弹窗 -->
  <ProviderTestForm ref="testFormRef" />
</template>

<style scoped>
.provider-list {
  max-height: calc(100vh - 330px);
  min-height: 120px;
  overflow-y: auto;
}

.provider-item {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 8px 10px;
  margin-bottom: 4px;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: var(--el-border-radius-base);
}

.provider-item:hover {
  background-color: var(--el-fill-color-light);
}

.provider-item.is-active {
  background-color: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-7);
}

/* 操作：默认隐藏（仍可 Tab 聚焦），悬停或卡片内有焦点时显示 */
.provider-actions {
  opacity: 0;
  transition: opacity var(--el-transition-duration);
}

.provider-item:hover .provider-actions,
.provider-item:focus-within .provider-actions {
  opacity: 1;
}

/* 触摸设备没有悬停，操作常显 */
@media (hover: none) {
  .provider-actions {
    opacity: 1;
  }
}

/* 窄屏时左右堆叠：列表限制高度，避免把模型列表挤到很下方；操作常显 */
@media (width <= 991px) {
  .provider-list {
    max-height: 320px;
  }

  .provider-actions {
    opacity: 1;
  }
}
</style>
