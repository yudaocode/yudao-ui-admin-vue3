<!-- 请假申请详情页 -->
<script lang="ts" setup>
import { getLeave } from '@/api/bpm/oa/leave'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils'
import { checkPermi } from '@/utils/permission'

defineOptions({ name: 'BpmOALeaveDetail' })

const props = defineProps({
  id: {
    type: [String, Number], // 流程详情传递的是 businessKey 字符串，由 parseId 解析
    default: undefined
  },
  readonly: {
    type: Boolean, // 只读，例如说：打印时
    default: false
  }
})

const { query } = useRoute()
const { push } = useRouter()

const detailLoading = ref(false)
const detailData = ref<any>({})

const updatable = computed(() => !props.readonly && checkPermi(['bpm:oa-leave:create'])) // 是否展示编辑：非只读，并且有请假的业务权限

/** 编辑请假：跳转到 create.vue 的编辑模式，只传递业务编号 */
function handleUpdate() {
  push({ name: 'OALeaveCreate', query: { id: parseId(props.id || query.id), type: 'update' } })
}

/** 加载请假详情 */
async function getDetail() {
  const id = parseId(props.id || query.id)
  if (!id) return
  detailLoading.value = true
  try {
    detailData.value = await getLeave(id)
  } finally {
    detailLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)

/** 提供 open 方法，用于重新加载详情 */
defineExpose({ open: getDetail })
</script>

<template>
  <ContentWrap>
    <!-- 编辑：是否可以修改由后端校验（审批中），保存后再在流程详情中审批 -->
    <div v-if="updatable" class="mb-10px flex justify-end">
      <el-button type="primary" plain @click="handleUpdate">
        <Icon icon="ep:edit" class="mr-5px" /> 编辑
      </el-button>
    </div>
    <el-descriptions :column="1" border>
      <el-descriptions-item label="请假类型">
        <DictTag :type="DICT_TYPE.BPM_OA_LEAVE_TYPE" :value="detailData.type" />
      </el-descriptions-item>
      <el-descriptions-item label="开始时间">
        {{ formatDate(detailData.startTime, 'YYYY-MM-DD') }}
      </el-descriptions-item>
      <el-descriptions-item label="结束时间">
        {{ formatDate(detailData.endTime, 'YYYY-MM-DD') }}
      </el-descriptions-item>
      <el-descriptions-item label="原因">
        {{ detailData.reason }}
      </el-descriptions-item>
    </el-descriptions>
  </ContentWrap>
</template>
