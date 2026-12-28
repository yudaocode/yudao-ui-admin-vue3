<!-- 试卷管理页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ExamPaperPageReqVO, ExamPaperRespVO } from '@/api/exam/paper'

import {
  copyPaper,
  deletePaper,
  getPaperPage,
  getPracticeBankNameList,
  publishPaper,
  updatePaperStatus
} from '@/api/exam/paper'
import { DICT_TYPE, ExamCategoryTypeEnum, ExamPaperStatusEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'
import { ExamCategoryTree } from '@/views/exam/category/components'

import PaperForm from './modules/form.vue'
import PaperPreview from './modules/preview.vue'
import PaperPrintForm from './modules/print-form.vue'

defineOptions({ name: 'ExamPaper' })

const router = useRouter()
const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<ExamPaperRespVO[]>([])
const queryParams = reactive<ExamPaperPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  categoryId: undefined,
  mode: undefined,
  status: undefined
})
const copyingId = ref<number>() // 正在复制的试卷编号，避免重复点击
const queryFormRef = ref<FormInstance>()
const categoryTreeRef = ref<InstanceType<typeof ExamCategoryTree>>()
const formRef = ref<InstanceType<typeof PaperForm>>()
const previewRef = ref<InstanceType<typeof PaperPreview>>()
const printFormRef = ref<InstanceType<typeof PaperPrintForm>>()

/** 查询列表 */
async function getList() {
  loading.value = true
  try {
    const data = await getPaperPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await getList()
}

/** 重置搜索条件，同时清空左侧分类的选中状态 */
async function resetQuery() {
  queryFormRef.value?.resetFields()
  queryParams.categoryId = undefined
  categoryTreeRef.value?.reset()
  await handleQuery()
}

/** 按分类筛选 */
async function handleCategoryChange(categoryId?: number) {
  queryParams.categoryId = categoryId
  await handleQuery()
}

/** 新增或编辑试卷 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 进入组卷页 */
function handleCompose(id: number) {
  return router.push({ name: 'ExamPaperCompose', params: { paperId: id } })
}

/** 发布试卷 */
// TODO @AI：“可能泄题”这种有点怪把？
async function handlePublish(row: ExamPaperRespVO) {
  const bankNames = await getPracticeBankNameList(row.id)
  const practiceTip =
    bankNames.length > 0 ? `「${bankNames.join('、')}」已开放刷题，可能泄题。` : ''
  try {
    await message.confirm(`${practiceTip}发布后不能再修改「${row.name}」的试题与分值，确认发布吗？`)
  } catch {
    return
  }
  // 发起发布
  await publishPaper(row.id, row.version)
  message.success('操作成功')
  // 刷新列表
  await getList()
}

/** 复制试卷 */
async function handleCopy(row: ExamPaperRespVO) {
  try {
    await message.confirm(`确认要复制「${row.name}」吗？新试卷会使用题库中最新的试题`)
  } catch {
    return
  }
  // 发起复制
  copyingId.value = row.id
  try {
    const data = await copyPaper(row.id)
    if (data.invalidQuestionIds.length > 0) {
      message.warning(`有 ${data.invalidQuestionIds.length} 道试题已停用或删除，请在组卷时替换`)
    } else {
      message.success('操作成功')
    }
    await handleCompose(data.id)
  } finally {
    copyingId.value = undefined
  }
}

/** 停用或启用试卷 */
async function handleStatus(row: ExamPaperRespVO) {
  const enable = row.status === ExamPaperStatusEnum.DISABLED
  try {
    await message.confirm(
      enable
        ? `确认要启用「${row.name}」吗？`
        : `停用后，新的考试不能再使用「${row.name}」，确认吗？`
    )
  } catch {
    return
  }
  // 发起修改
  await updatePaperStatus(
    row.id,
    enable ? ExamPaperStatusEnum.PUBLISHED : ExamPaperStatusEnum.DISABLED
  )
  message.success('操作成功')
  // 刷新列表
  await getList()
}

/** 删除试卷 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deletePaper(id)
  message.success('删除成功')
  // 刷新列表
  await getList()
}

/** 分发「更多」下拉里的行操作 */
function handleCommand(command: string, row: ExamPaperRespVO) {
  switch (command) {
    case 'handleCopy':
      return handleCopy(row)
    case 'handlePrint':
      printFormRef.value?.open(row)
      break
    case 'handleDelete':
      return handleDelete(row.id)
    default:
      break
  }
}

/** 初始化 */
onMounted(getList)
</script>

<template>
  <ElRow :gutter="16">
    <!-- 左侧分类 -->
    <ElCol :span="5" :xs="24">
      <ContentWrap>
        <ExamCategoryTree
          ref="categoryTreeRef"
          :type="ExamCategoryTypeEnum.PAPER"
          @change="handleCategoryChange"
        />
      </ContentWrap>
    </ElCol>
    <ElCol :span="19" :xs="24">
      <!-- 搜索 -->
      <ContentWrap>
        <ElForm
          ref="queryFormRef"
          class="-mb-15px"
          :model="queryParams"
          :inline="true"
          label-width="68px"
        >
          <ElFormItem label="试卷名称" prop="name">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入试卷名称"
              clearable
              class="!w-240px"
              @keyup.enter="handleQuery"
            />
          </ElFormItem>
          <ElFormItem label="组卷模式" prop="mode">
            <ElSelect
              v-model="queryParams.mode"
              placeholder="请选择组卷模式"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_PAPER_MODE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="状态" prop="status">
            <ElSelect
              v-model="queryParams.status"
              placeholder="请选择状态"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_PAPER_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem>
            <ElButton @click="handleQuery">
              <Icon icon="ep:search" class="mr-5px" />
              搜索
            </ElButton>
            <ElButton @click="resetQuery">
              <Icon icon="ep:refresh" class="mr-5px" />
              重置
            </ElButton>
            <ElButton v-hasPermi="['exam:paper:create']" type="primary" plain @click="handleForm()">
              <Icon icon="ep:plus" class="mr-5px" />
              新增
            </ElButton>
          </ElFormItem>
        </ElForm>
      </ContentWrap>

      <!-- 列表 -->
      <ContentWrap>
        <ElTable v-loading="loading" :data="list">
          <ElTableColumn label="试卷名称" min-width="160" show-overflow-tooltip>
            <template #default="scope">
              <ElButton link type="primary" @click="previewRef?.open(scope.row.id)">
                {{ scope.row.name }}
              </ElButton>
            </template>
          </ElTableColumn>
          <ElTableColumn label="分类" align="center" prop="categoryName" width="100" />
          <ElTableColumn label="组卷模式" align="center" width="90">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.EXAM_PAPER_MODE" :value="scope.row.mode" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="总分 / 自动判分" align="center" width="120">
            <template #default="scope">
              {{ scope.row.totalScore }} / {{ scope.row.objectiveScore }}
            </template>
          </ElTableColumn>
          <ElTableColumn label="题数 / 时长" align="center" width="120">
            <template #default="scope">
              {{ scope.row.questionCount }} 题 / {{ scope.row.suggestMinutes }} 分钟
            </template>
          </ElTableColumn>
          <ElTableColumn label="状态" align="center" width="100">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.EXAM_PAPER_STATUS" :value="scope.row.status" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="使用考试" align="center" prop="examCount" width="80" />
          <ElTableColumn
            label="发布时间"
            align="center"
            prop="publishTime"
            width="170"
            :formatter="dateTimeColumnFormatter"
          />
          <ElTableColumn label="操作" align="center" width="210" fixed="right">
            <template #default="scope">
              <div class="flex items-center justify-center">
                <template v-if="scope.row.status === ExamPaperStatusEnum.DRAFT">
                  <ElButton
                    v-hasPermi="['exam:paper:update']"
                    link
                    type="primary"
                    @click="handleForm(scope.row.id)"
                  >
                    编辑
                  </ElButton>
                  <ElButton
                    v-hasPermi="['exam:paper:update']"
                    link
                    type="primary"
                    @click="handleCompose(scope.row.id)"
                  >
                    组卷
                  </ElButton>
                  <ElButton
                    v-hasPermi="['exam:paper:publish']"
                    link
                    type="success"
                    @click="handlePublish(scope.row)"
                  >
                    发布
                  </ElButton>
                </template>
                <ElButton
                  v-else
                  v-hasPermi="['exam:paper:update']"
                  link
                  :type="scope.row.status === ExamPaperStatusEnum.DISABLED ? 'success' : 'warning'"
                  @click="handleStatus(scope.row)"
                >
                  {{ scope.row.status === ExamPaperStatusEnum.DISABLED ? '启用' : '停用' }}
                </ElButton>
                <ElDropdown
                  v-hasPermi="['exam:paper:copy', 'exam:paper:print', 'exam:paper:delete']"
                  class="ml-12px"
                  @command="(command: string) => handleCommand(command, scope.row)"
                >
                  <ElButton type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</ElButton>
                  <template #dropdown>
                    <ElDropdownMenu>
                      <ElDropdownItem
                        v-if="checkPermi(['exam:paper:copy'])"
                        command="handleCopy"
                        :disabled="copyingId === scope.row.id"
                      >
                        <Icon icon="ep:document-copy" />复制
                      </ElDropdownItem>
                      <ElDropdownItem v-if="checkPermi(['exam:paper:print'])" command="handlePrint">
                        <Icon icon="ep:printer" />打印
                      </ElDropdownItem>
                      <ElDropdownItem
                        v-if="checkPermi(['exam:paper:delete'])"
                        command="handleDelete"
                      >
                        <Icon icon="ep:delete" />删除
                      </ElDropdownItem>
                    </ElDropdownMenu>
                  </template>
                </ElDropdown>
              </div>
            </template>
          </ElTableColumn>
        </ElTable>
        <!-- 分页 -->
        <Pagination
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="getList"
        />
      </ContentWrap>
    </ElCol>
  </ElRow>

  <!-- 表单弹窗 -->
  <PaperForm ref="formRef" @success="getList" />
  <!-- 预览弹窗 -->
  <PaperPreview ref="previewRef" />
  <!-- 打印弹窗 -->
  <PaperPrintForm ref="printFormRef" />
</template>
