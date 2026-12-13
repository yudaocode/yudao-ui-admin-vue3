<!-- 项目公告列表 -->
<script lang="ts" setup>
import type { PmsProjectAnnouncementRespVO } from '@/api/pms/pm/project/announcement'

import {
  deleteProjectAnnouncement,
  getProjectAnnouncementList
} from '@/api/pms/pm/project/announcement'
import { dateTimeColumnFormatter } from '@/utils/date'

import ProjectAnnouncementForm from './announcement-form.vue'

defineOptions({ name: 'PmsProjectAnnouncementList' })

const props = defineProps<{ projectId: number; editable: boolean }>()

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<PmsProjectAnnouncementRespVO[]>([])
const formRef = ref<InstanceType<typeof ProjectAnnouncementForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getProjectAnnouncementList(props.projectId)
  } finally {
    loading.value = false
  }
}

/** 新增或编辑项目公告 */
function handleForm(id?: number) {
  return formRef.value?.open(props.projectId, id)
}

/** 删除项目公告 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteProjectAnnouncement(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <div>
    <!-- 公告列表标题与操作 -->
    <div class="mb-16px flex items-center justify-between">
      <h3 class="m-0 text-18px font-600">项目公告（{{ list.length }}）</h3>
      <el-button
        v-if="editable"
        v-hasPermi="['pms:pm:project:update']"
        type="primary"
        @click="handleForm()"
      >
        发布公告
      </el-button>
    </div>

    <!-- 公告列表 -->
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true">
      <el-table-column label="公告内容" min-width="360">
        <template #default="scope">
          <div class="line-clamp-2 whitespace-pre-wrap leading-22px">
            {{ scope.row.content }}
          </div>
        </template>
      </el-table-column>
      <el-table-column align="center" label="附件" width="110">
        <template #default="scope">
          <el-dropdown v-if="scope.row.fileUrls?.length" trigger="click">
            <el-button link type="primary">{{ scope.row.fileUrls.length }} 个附件</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-for="(url, index) in scope.row.fileUrls" :key="url">
                  <el-link :href="url" target="_blank">附件 {{ Number(index) + 1 }}</el-link>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="发布人" min-width="140" prop="creatorUserName" />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        label="发布时间"
        prop="createTime"
        width="180"
      />
      <el-table-column v-if="editable" align="center" fixed="right" label="操作" width="120">
        <template #default="scope">
          <el-button
            v-hasPermi="['pms:pm:project:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['pms:pm:project:update']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 表单弹窗 -->
    <ProjectAnnouncementForm ref="formRef" @success="handleRefresh" />
  </div>
</template>
