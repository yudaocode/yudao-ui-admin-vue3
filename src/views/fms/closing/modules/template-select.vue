<script lang="ts" setup>
import type { FmsClosingTemplateRespVO } from '@/api/fms/closing/template'
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'

import { deleteClosingTemplate, getClosingTemplateList } from '@/api/fms/closing/template'
import { DICT_TYPE, FMS_CLOSING_TEMPLATE_CATEGORY } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { useFmsStore } from '@/views/fms/store/fms'

import ClosingTemplateForm from './template-form.vue'

defineOptions({ name: 'FmsClosingTemplateSelect' })

const props = defineProps<{
  accountSetId: number // 账套编号
  subjects: FmsSubjectRespVO[] // 末级科目列表
}>()
const emit = defineEmits<{
  select: [template?: FmsClosingTemplateRespVO]
}>()
const message = useMessage()
const { t } = useI18n()
const fmsStore = useFmsStore()
const dialogVisible = ref(false)
const loading = ref(false)
const category = ref<number>(FMS_CLOSING_TEMPLATE_CATEGORY.DAILY_EXPENSE)
const templates = ref<FmsClosingTemplateRespVO[]>([]) // 结账模板列表
const templateFormRef = ref<InstanceType<typeof ClosingTemplateForm>>()
const categoryOptions = getIntDictOptions(DICT_TYPE.FMS_CLOSING_TEMPLATE_CATEGORY)
const filteredTemplates = computed(() =>
  templates.value.filter((item) => item.category === category.value)
) // 当前分类的模板列表

/** 打开弹窗 */
async function open() {
  category.value = FMS_CLOSING_TEMPLATE_CATEGORY.DAILY_EXPENSE
  dialogVisible.value = true
  await handleRefresh()
}

/** 刷新结账模板列表 */
async function handleRefresh() {
  loading.value = true
  try {
    templates.value = await getClosingTemplateList(props.accountSetId)
  } finally {
    loading.value = false
  }
}

/** 使用结账模板 */
function selectTemplate(template: FmsClosingTemplateRespVO) {
  emit('select', template)
  dialogVisible.value = false
}

/** 新增结账方案 */
function createBlankScheme() {
  emit('select')
  dialogVisible.value = false
}

/** 处理新增操作 */
function handleCreate(command: 'template' | 'scheme') {
  if (command === 'template') {
    templateFormRef.value?.open('create', undefined, category.value)
    return
  }
  createBlankScheme()
}

/** 删除结账模板 */
async function handleDelete(template: FmsClosingTemplateRespVO) {
  if (!template.id) {
    return
  }
  try {
    await message.delConfirm(`确认删除结账模板“${template.name}”吗？`)
  } catch {
    return
  }
  await deleteClosingTemplate(props.accountSetId, template.id)
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="选择结转模板" width="760px">
    <div class="mb-16px flex items-center gap-20px">
      <ElTabs
        v-model="category"
        class="min-w-0 flex-1 [&_.el-tabs__content]:hidden [&_.el-tabs__header]:!m-0"
      >
        <ElTabPane
          v-for="item in categoryOptions"
          :key="item.value"
          :label="item.label"
          :name="item.value"
        />
      </ElTabs>
      <ElDropdown
        v-if="fmsStore.isAccountSetWritable"
        v-hasPermi="['fms:closing:update']"
        trigger="click"
        @command="handleCreate"
      >
        <ElButton type="primary" plain>
          <Icon icon="ep:plus" class="mr-5px" />新增
          <Icon icon="ep:arrow-down" class="ml-5px" />
        </ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem command="template">新增模板</ElDropdownItem>
            <ElDropdownItem command="scheme">新增方案</ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
    </div>

    <!-- 结账模板列表 -->
    <ElTable
      v-loading="loading"
      :data="filteredTemplates"
      border
      stripe
      highlight-current-row
      @row-dblclick="selectTemplate"
    >
      <ElTableColumn label="模板名称" prop="name" min-width="260" />
      <ElTableColumn label="分录数" align="center" width="90">
        <template #default="scope">{{ scope.row.subjects.length }}</template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="210">
        <template #default="scope">
          <ElButton link type="primary" @click="selectTemplate(scope.row)">使用</ElButton>
          <template v-if="fmsStore.isAccountSetWritable">
            <ElButton
              v-hasPermi="['fms:closing:update']"
              link
              type="primary"
              @click="templateFormRef?.open('update', scope.row)"
            >
              编辑
            </ElButton>
            <ElButton
              v-hasPermi="['fms:closing:update']"
              link
              type="danger"
              @click="handleDelete(scope.row)"
            >
              删除
            </ElButton>
          </template>
        </template>
      </ElTableColumn>
    </ElTable>
    <div class="mt-12px text-12px text-[var(--el-text-color-secondary)]">
      双击模板可直接进入结账方案表单
    </div>
  </Dialog>

  <!-- 添加或修改结账模板 -->
  <ClosingTemplateForm
    ref="templateFormRef"
    :account-set-id="accountSetId"
    :subjects="subjects"
    @success="handleRefresh"
  />
</template>
