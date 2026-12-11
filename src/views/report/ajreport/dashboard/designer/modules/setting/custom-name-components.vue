<script lang="ts" setup>
import { nameMap } from '@/views/report/ajreport/dashboard/components/core/maps/world-name-map'

defineOptions({ name: 'CustomNameComponents' })

const props = defineProps({
  formData: Array as PropType<any[]>
})
const emit = defineEmits<{
  'update:formData': [value?: any[]]
  change: [value?: any[]]
}>()

const country = ref('')
const name = ref('')
const dialogVisible = ref(false)
const flag = ref(true) // true 新增， false 编辑
const indexEditor = ref(-1) // 编辑第几个数据

/** 回传修改后的数组 */
const emitFormData = () => {
  emit('update:formData', props.formData)
  emit('change', props.formData)
}

/** 弹出框关闭 */
const handleClose = () => {
  dialogVisible.value = false
  country.value = ''
  name.value = ''
}

/** 新增 */
const handleAddClick = () => {
  country.value = ''
  name.value = ''
  flag.value = true
  dialogVisible.value = true
}

/** 确定 */
const handleSaveClick = () => {
  if (flag.value) {
    // 新增
    props.formData!.push({ country: country.value, name: name.value })
  } else {
    // 编辑
    props.formData![indexEditor.value].country = country.value
    props.formData![indexEditor.value].name = name.value
  }
  dialogVisible.value = false
  emitFormData()
}

/** 编辑 */
const handleEditorClick = (index, row) => {
  flag.value = false
  country.value = row.country
  name.value = row.name
  dialogVisible.value = true
  indexEditor.value = index
}

/** 移除别名 */
const handleRemove = (index) => {
  props.formData!.splice(index, 1)
  emitFormData()
}
</script>

<template>
  <div>
    <el-button type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />新增
    </el-button>
    <el-table :data="formData" class="w-full">
      <el-table-column prop="country" label="国家" align="center" />
      <el-table-column prop="name" label="别名" align="center" />
      <el-table-column label="操作" align="center" min-width="100">
        <template #default="scope">
          <span class="editor" @click="handleEditorClick(scope.$index, scope.row)"> 编辑 </span>
          <el-divider direction="vertical" />
          <span class="editor" @click="handleRemove(scope.$index)"> 删除 </span>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog title="新增" v-model="dialogVisible" width="30%" :before-close="handleClose">
      <el-form @submit.prevent>
        <el-form-item label="国家">
          <el-select v-model="country" class="!w-200px" placeholder="请选择国家" size="small">
            <el-option v-for="(item, index) in Object.values(nameMap)" :key="index" :value="item">
              {{ item }}
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="别名">
          <el-input v-model="name" class="!w-200px" placeholder="请输入别名" size="small" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button size="small" @click="dialogVisible = false">取 消</el-button>
          <el-button size="small" type="primary" @click="handleSaveClick">确 定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>
