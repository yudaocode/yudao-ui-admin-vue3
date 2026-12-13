<!-- 装修模板列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { DiyTemplatePageReqVO, DiyTemplateRespVO } from '@/api/mall/promotion/diy/template'

import {
  deleteDiyTemplate,
  getDiyTemplatePage,
  useDiyTemplate
} from '@/api/mall/promotion/diy/template'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

import DiyTemplateForm from './modules/form.vue'

defineOptions({ name: 'DiyTemplate' })

const message = useMessage()
const { t } = useI18n()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<DiyTemplateRespVO[]>([])
const queryParams = reactive<DiyTemplatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  createTime: [] as string[]
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof DiyTemplateForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDiyTemplatePage(queryParams)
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

/** 新增或编辑装修模板 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除装修模板 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteDiyTemplate(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 使用装修模板 */
async function handleUse(row: DiyTemplateRespVO) {
  try {
    await message.confirm(`是否使用模板“${row.name}”?`)
    // 发起使用
    await useDiyTemplate(row.id!)
    message.success('使用成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 打开装修页面 */
function handleDecorate(id: number) {
  push({ name: 'DiyTemplateDecorate', params: { id } })
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
})
</script>

<template>
  <DocAlert title="【营销】商城装修" url="https://doc.iocoder.cn/mall/diy/" />

  <ContentWrap>
    <!-- 搜索 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="模板名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入模板名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['promotion:diy-template:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="编号" align="center" prop="id" />
      <el-table-column label="预览图" align="center" prop="previewPicUrls">
        <template #default="scope">
          <el-image
            class="h-40px max-w-40px"
            v-for="(url, index) in scope.row.previewPicUrls"
            :key="index"
            :src="url"
            :preview-src-list="scope.row.previewPicUrls"
            :initial-index="Number(index)"
            preview-teleported
          />
        </template>
      </el-table-column>
      <el-table-column label="模板名称" align="center" prop="name" min-width="180" />
      <el-table-column label="是否使用" align="center" prop="used">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.used" />
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="180" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="200">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleDecorate(scope.row.id)"
            v-hasPermi="['promotion:diy-template:update']"
          >
            装修
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['promotion:diy-template:update']"
          >
            编辑
          </el-button>
          <template v-if="!scope.row.used">
            <el-button
              link
              type="primary"
              @click="handleUse(scope.row)"
              v-hasPermi="['promotion:diy-template:use']"
            >
              使用
            </el-button>
            <el-button
              link
              type="danger"
              @click="handleDelete(scope.row.id)"
              v-hasPermi="['promotion:diy-template:delete']"
            >
              删除
            </el-button>
          </template>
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

  <!-- 表单弹窗 -->
  <DiyTemplateForm ref="formRef" @success="handleRefresh" />
</template>
