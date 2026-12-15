<script lang="ts" setup>
import type { UploadRawFile } from 'element-plus'

import type { Reply } from './types'
import type { MpMaterialUploadRespVO } from '@/api/mp/material'

import { uploadTemporaryMaterial } from '@/api/mp/material'
import { createUploadRequest } from '@/components/upload/use-upload'
import { WxMaterialSelect } from '@/views/mp/components/wx-material-select'
import { WxVoicePlayer } from '@/views/mp/components/wx-voice-play'
import { UploadType, useBeforeUpload } from '@/views/mp/hooks/use-upload'

const props = defineProps<{
  modelValue: Reply
}>()
const emit = defineEmits<{
  'update:modelValue': [value: Reply]
}>()
const reply = computed<Reply>({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const showDialog = ref(false)
const fileList = ref([])
const uploadData = reactive({
  accountId: reply.value.accountId,
  type: 'voice',
  title: '',
  introduction: ''
})

/** 上传前校验语音 */
function beforeVoiceUpload(rawFile: UploadRawFile) {
  return useBeforeUpload(UploadType.Voice, 2)(rawFile)
}

/** 上传临时素材 */
const uploadRequest = createUploadRequest((file, onUploadProgress) =>
  uploadTemporaryMaterial({ ...uploadData, file }, onUploadProgress)
)

/** 上传成功后选中素材 */
function onUploadSuccess(res: IResponse<MpMaterialUploadRespVO>) {
  // 清空上传时的各种数据
  fileList.value = []
  uploadData.title = ''
  uploadData.introduction = ''

  // 上传好的文件，本质是个素材，所以可以进行选中
  selectMaterial(res.data)
}

/** 删除已选语音 */
function onDelete() {
  reply.value.mediaId = null
  reply.value.url = null
  reply.value.name = null
}

/** 选择素材后设置 */
function selectMaterial(item: Pick<Reply, 'mediaId' | 'name' | 'url'>) {
  showDialog.value = false

  // reply.value.type = ReplyType.Voice
  reply.value.mediaId = item.mediaId
  reply.value.url = item.url
  reply.value.name = item.name
}
</script>

<template>
  <div>
    <div class="select-item2" v-if="reply.url">
      <p class="item-name">{{ reply.name }}</p>
      <el-row class="ope-row" justify="center">
        <WxVoicePlayer :url="reply.url" />
      </el-row>
      <el-row class="ope-row" justify="center">
        <el-button type="danger" circle @click="onDelete"><Icon icon="ep:delete" /></el-button>
      </el-row>
    </div>
    <el-row v-else style="text-align: center">
      <!-- 选择素材 -->
      <el-col :span="12" class="col-select">
        <el-button type="success" @click="showDialog = true">
          素材库选择<Icon icon="ep:circle-check" />
        </el-button>
        <el-dialog
          title="选择语音"
          v-model="showDialog"
          width="90%"
          append-to-body
          destroy-on-close
        >
          <WxMaterialSelect
            type="voice"
            :account-id="reply.accountId"
            @select-material="selectMaterial"
          />
        </el-dialog>
      </el-col>
      <!-- 文件上传 -->
      <el-col :span="12" class="col-add">
        <el-upload
          :http-request="uploadRequest"
          multiple
          :limit="1"
          :file-list="fileList"
          :before-upload="beforeVoiceUpload"
          :on-success="onUploadSuccess"
        >
          <el-button type="primary">点击上传</el-button>
          <template #tip>
            <div class="el-upload__tip">
              格式支持 mp3/wma/wav/amr，文件大小不超过 2M，播放长度不超过 60s
            </div>
          </template>
        </el-upload>
      </el-col>
    </el-row>
  </div>
</template>

<style lang="scss" scoped>
.select-item2 {
  padding: 10px;
  margin: 0 auto 10px;
  border: 1px solid #eaeaea;

  .item-name {
    overflow: hidden;
    font-size: 12px;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;

    .ope-row {
      width: 100%;
      padding-top: 10px;
      text-align: center;
    }
  }

  .col-select {
    width: 49.5%;
    height: 160px;
    padding: 50px 0;
    border: 1px solid rgb(234 234 234);
  }

  .col-add {
    float: right;
    width: 49.5%;
    height: 160px;
    padding: 50px 0;
    border: 1px solid rgb(234 234 234);

    .el-upload__tip {
      line-height: 18px;
      text-align: center;
    }
  }
}
</style>
