<template>
  <div>
    <el-input clearable v-model.trim="uploadImgUrl" size="small" @change="changeInput">
      <template #append>
        <i class="iconfont iconfolder-o"></i>
        <input type="file" class="file" ref="files" @change="getImages" />
      </template>
    </el-input>
  </div>
</template>
<script>
// TODO @AI：代码风格，要改成 vue3 么？
// TODO @AI：unocss？
import { ElMessage } from 'element-plus'
import { useUpload } from '@/components/UploadFile/src/useUpload'
export default {
  name: 'CustomUpload',
  props: {
    value: {
      type: String,
      default: ''
    }
  },
  emits: ['update:value', 'input', 'change'],
  data() {
    return {
      fileList: [],
      uploadImgUrl: ''
    }
  },
  created() {
    this.uploadImgUrl = this.value
  },
  methods: {
    getImages(el) {
      let file = el.target.files[0]
      if (!file) return
      let type = file.type.split('/')[0]
      if (type === 'image') {
        this.upload(file)
      } else {
        ElMessage.warning('只能上传图片格式')
      }
    },
    // 上传走宿主文件服务，直接使用返回的完整地址
    async upload(file) {
      let res
      try {
        res = await useUpload().httpRequest({ file, filename: file.name })
      } catch (error) {
        ElMessage.error(error?.message || '上传失败！')
        return
      }
      this.uploadImgUrl = res.data
      this.$emit('update:value', this.uploadImgUrl)
      this.$emit('input', this.uploadImgUrl)
      this.$emit('change', this.uploadImgUrl)
    },
    changeInput(e) {
      if (e) {
        this.uploadImgUrl = e
      } else {
        this.$refs.files.value = ''
        this.uploadImgUrl = ''
      }
      this.$emit('update:value', this.uploadImgUrl)
      this.$emit('input', this.uploadImgUrl)
      this.$emit('change', this.uploadImgUrl)
    }
  }
}
</script>
<style lang="scss">
.aj-dashboard-designer {
  .file {
    position: absolute;
    top: 0;
    right: 0;
    width: 100%;
    padding: 100%;
    opacity: 0;
  }

  .el-input-group__append,
  .el-input-group__prepend {
    padding: 0 10px !important;
    overflow: hidden;
  }

  .el-input-group__append .iconfont {
    font-size: 12px;
  }
}
</style>
