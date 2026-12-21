<!-- 我的工作站 - 上下工状态栏 -->
<script lang="ts" setup>
import type { MesProWorkRecordRespVO } from '@/api/mes/pro/workrecord'

import { clockInWorkRecord, clockOutWorkRecord, getMyWorkRecord } from '@/api/mes/pro/workrecord'
import { MesProWorkRecordTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { MdWorkstationSelect } from '@/views/mes/md/workstation/components'

defineOptions({ name: 'WorkRecordStatusBar' })

const emit = defineEmits<{
  (e: 'change'): void // 上工/下工操作完成后触发，通知父组件刷新列表
}>()

const message = useMessage()
const myWorkstation = ref<MesProWorkRecordRespVO | null>(null) // 当前工作站绑定状态
const clockInPopoverVisible = ref(false)
const selectedWorkstationId = ref<number>()
const isClockIn = computed(() => myWorkstation.value?.type === MesProWorkRecordTypeEnum.CLOCK_IN)

/** 查询当前用户工作站 */
async function loadMyWorkstation() {
  myWorkstation.value = await getMyWorkRecord()
}

/** 上工 */
async function handleClockIn() {
  if (!selectedWorkstationId.value) {
    return
  }
  try {
    await clockInWorkRecord(selectedWorkstationId.value)
    message.success('上工成功')
    clockInPopoverVisible.value = false
    selectedWorkstationId.value = undefined
    await loadMyWorkstation()
    emit('change')
  } catch {}
}

/** 下工 */
async function handleClockOut() {
  try {
    await message.confirm('确认下工当前工作站？')
  } catch {
    return
  }
  await clockOutWorkRecord()
  message.success('下工成功')
  await loadMyWorkstation()
  emit('change')
}

/** 初始化 */
onMounted(loadMyWorkstation)
</script>

<template>
  <div
    class="flex items-center justify-between p-12px mb-16px rounded-8px border border-solid border-[var(--el-border-color-lighter)] bg-[var(--el-fill-color-light)]"
  >
    <div class="flex items-center gap-8px">
      <span class="font-600 text-14px text-[var(--el-text-color-primary)]">我的工作站</span>
      <ElDivider direction="vertical" />
      <template v-if="isClockIn">
        <ElTag type="success" effect="plain" round class="!inline-flex !items-center">
          <Icon icon="ep:check" class="mr-4px" />
          {{ myWorkstation!.workstationCode }} - {{ myWorkstation!.workstationName }}
        </ElTag>
        <span class="ml-4px text-13px text-[var(--el-text-color-secondary)]">
          上工时间：{{ formatDateTime(myWorkstation!.clockInTime) }}
        </span>
      </template>
      <template v-else>
        <ElTag type="info" effect="plain" round>当前未上工</ElTag>
      </template>
    </div>
    <div class="flex-shrink-0" v-hasPermi="['mes:pro-workrecord:clock']">
      <ElPopover
        v-if="!isClockIn"
        :visible="clockInPopoverVisible"
        placement="bottom-end"
        :width="320"
        trigger="click"
      >
        <template #reference>
          <ElButton type="success" plain @click="clockInPopoverVisible = true">
            <Icon icon="ep:video-play" class="mr-5px" /> 上工
          </ElButton>
        </template>
        <div>
          <p class="mb-8px font-bold">选择工作站</p>
          <MdWorkstationSelect
            v-model="selectedWorkstationId"
            placeholder="请选择工作站"
            class="w-full"
          />
          <div class="mt-12px text-right">
            <ElButton size="small" @click="clockInPopoverVisible = false">取消</ElButton>
            <ElButton
              size="small"
              type="success"
              :disabled="!selectedWorkstationId"
              @click="handleClockIn"
            >
              确认上工
            </ElButton>
          </div>
        </div>
      </ElPopover>
      <ElButton v-if="isClockIn" type="danger" plain @click="handleClockOut">
        <Icon icon="ep:video-pause" class="mr-5px" /> 下工
      </ElButton>
    </div>
  </div>
</template>
