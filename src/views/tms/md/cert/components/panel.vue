<!-- 证照维护面板：承运商、车辆、司机共用 -->
<script lang="ts" setup>
import type { TmsCertRespVO } from '@/api/tms/md/cert'

import { deleteCert, getCertList } from '@/api/tms/md/cert'
import { createImageViewer } from '@/components/image-viewer'
import { DICT_TYPE, TmsCertStateEnum } from '@/utils/constants'

import CertForm from './form.vue'
import CertStateTag from './state-tag.vue'

defineOptions({ name: 'TmsCertPanel' })
const props = defineProps<{
  ownerType: number // 归属类型，参见 TmsCertOwnerTypeEnum 枚举
  ownerId: number // 归属对象编号
  trailer?: boolean // 是否挂车
}>()
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const loading = ref(false)
const list = ref<TmsCertRespVO[]>([])
const formRef = ref<InstanceType<typeof CertForm>>()

/** 加载证照列表 */
async function loadList() {
  loading.value = true
  try {
    list.value = await getCertList(props.ownerType, props.ownerId)
  } finally {
    loading.value = false
  }
}

/** 新增或编辑证照 */
function handleForm(row?: TmsCertRespVO) {
  return formRef.value?.open(row)
}

/** 保存成功后刷新，并通知父组件重新计算可派状态 */
async function handleSuccess() {
  await loadList()
  emit('change')
}

/** 删除证照 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteCert(id)
  message.success('删除成功')
  // 刷新列表
  await handleSuccess()
}

/** 预览附件 */
function handlePreview(urls: string[]) {
  createImageViewer({ urlList: urls })
}

watch(() => props.ownerId, loadList, { immediate: true })
</script>

<template>
  <div>
    <div class="mb-12px flex items-center justify-between">
      <span class="text-12px text-gray-500">
        状态按当天实时计算；每类证照只保留一条，到期后请编辑原记录的日期和附件，已过期的证照不允许删除
      </span>
      <ElButton v-hasPermi="['tms:cert:create']" plain type="primary" @click="handleForm()">
        <Icon class="mr-5px" icon="ep:plus" />
        新增证照
      </ElButton>
    </div>
    <ElTable v-loading="loading" :data="list" border>
      <ElTableColumn align="center" label="证照类型" prop="certificateType" width="160">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_CERT_TYPE" :value="row.certificateType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="证号/保单号" prop="certificateNo" min-width="140" />
      <ElTableColumn align="center" label="发证机关" prop="issuer" min-width="140" />
      <ElTableColumn align="center" label="生效日期" prop="startDate" width="110" />
      <ElTableColumn align="center" label="到期日期" width="110">
        <template #default="{ row }">
          {{ row.expireDate || '长期有效' }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" width="170">
        <template #default="{ row }">
          <CertStateTag :remain-days="row.remainDays" :state="row.state" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="200">
        <template #default="{ row }">
          <ElButton
            v-if="row.fileUrls?.length"
            link
            type="primary"
            @click="handlePreview(row.fileUrls)"
          >
            看图
          </ElButton>
          <ElButton v-hasPermi="['tms:cert:update']" link type="primary" @click="handleForm(row)">
            编辑
          </ElButton>
          <ElButton
            v-if="row.state !== TmsCertStateEnum.EXPIRED"
            v-hasPermi="['tms:cert:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 表单弹窗 -->
    <CertForm
      ref="formRef"
      :owner-id="ownerId"
      :owner-type="ownerType"
      :trailer="trailer"
      @success="handleSuccess"
    />
  </div>
</template>
