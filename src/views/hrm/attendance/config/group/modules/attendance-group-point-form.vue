<!-- 考勤组打卡地点表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmAttendancePoint } from '@/api/hrm/attendance/group'
import { MapDialog } from '@/components/map'
import { HRM_ATTENDANCE_POINT_RADIUS_OPTIONS } from '@/utils/constants'

defineOptions({ name: 'HrmAttendanceGroupPointForm' })

const emit = defineEmits<{ confirm: [point: HrmAttendancePoint] }>() // 定义组件事件

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formData = ref<HrmAttendancePoint>(createDefaultPoint()) // 表单数据
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '地点名称不能为空', trigger: 'blur' }],
  address: [{ required: true, message: '打卡地址不能为空', trigger: 'blur' }],
  longitude: [{ required: true, message: '经度不能为空', trigger: 'change' }],
  latitude: [{ required: true, message: '纬度不能为空', trigger: 'change' }],
  radius: [{ required: true, message: '打卡范围不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>() // 表单 Ref
const mapDialogRef = ref<InstanceType<typeof MapDialog>>() // 地图选点 Ref

/** 打开弹窗 */
function open(point?: HrmAttendancePoint) {
  dialogVisible.value = true
  dialogTitle.value = point ? '编辑打卡地址' : '新增打卡地址'
  resetForm()
  if (point) {
    formData.value = { ...point }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 发送操作成功的事件
  emit('confirm', { ...formData.value })
  dialogVisible.value = false
}

/** 打开地图坐标拾取 */
function openMap() {
  const longitude = Number.isFinite(formData.value.longitude) ? formData.value.longitude : undefined
  const latitude = Number.isFinite(formData.value.latitude) ? formData.value.latitude : undefined
  mapDialogRef.value?.open(longitude, latitude)
}

/** 回填地图坐标和地址 */
function handleMapConfirm(data: { longitude: string; latitude: string; address: string }) {
  formData.value.longitude = Number(data.longitude)
  formData.value.latitude = Number(data.latitude)
  if (data.address) {
    formData.value.address = data.address
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = createDefaultPoint()
  formRef.value?.resetFields()
}

/** 创建默认打卡地点 */
function createDefaultPoint(): HrmAttendancePoint {
  return {
    name: '',
    address: '',
    latitude: undefined,
    longitude: undefined,
    radius: 300
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="640">
    <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="100px">
      <ElFormItem label="地点名称" prop="name">
        <ElInput v-model="formData.name" maxlength="50" placeholder="请输入地点名称" />
      </ElFormItem>
      <ElFormItem label="打卡地址" prop="address">
        <ElInput v-model="formData.address" maxlength="255" placeholder="请选择或输入地址" />
      </ElFormItem>
      <ElFormItem label="经纬度" required>
        <div class="flex w-1/1 items-center gap-8px">
          <ElFormItem prop="longitude" class="!mb-0 flex-1">
            <ElInputNumber
              v-model="formData.longitude"
              :controls="false"
              :min="-180"
              :max="180"
              :precision="6"
              class="!w-1/1"
              placeholder="经度"
            />
          </ElFormItem>
          <ElFormItem prop="latitude" class="!mb-0 flex-1">
            <ElInputNumber
              v-model="formData.latitude"
              :controls="false"
              :min="-90"
              :max="90"
              :precision="6"
              class="!w-1/1"
              placeholder="纬度"
            />
          </ElFormItem>
          <ElButton type="primary" @click="openMap">地图选点</ElButton>
        </div>
      </ElFormItem>
      <ElFormItem label="打卡范围" prop="radius">
        <div class="flex items-center gap-10px">
          <ElSelect v-model="formData.radius" class="!w-240px">
            <ElOption
              v-for="radius in HRM_ATTENDANCE_POINT_RADIUS_OPTIONS"
              :key="radius"
              :label="`${radius} 米`"
              :value="radius"
            />
          </ElSelect>
        </div>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
  <MapDialog ref="mapDialogRef" @confirm="handleMapConfirm" />
</template>
