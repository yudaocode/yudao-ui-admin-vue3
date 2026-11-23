<template>
  <video
    :style="styleColor"
    :src="styleColor.videoAdress"
    controls="controls"
    :loop="styleColor.loop"
    :autoplay="styleColor.autoplay"
    :muted="styleColor.autoplay"
  >
    您的浏览器不支持 video 标签。
  </video>
</template>

<script>
// TODO @AI：优化代码；
// TODO @AI：uncoss
import widgetMixin from '@/views/report/ajreport/dashboard/designer/support/widgetMixin'

export default {
  name: 'WidgetVideo',
  components: {},
  mixins: [widgetMixin],
  props: {
    value: Object,
    ispreview: Boolean
  },
  data() {
    return {
      options: {}
    }
  },
  computed: {
    transStyle() {
      return this.objToOne(this.options)
    },
    styleColor() {
      return {
        position: this.ispreview ? 'absolute' : 'static',
        width: this.transStyle.width + 'px',
        height: this.transStyle.height + 'px',
        left: this.transStyle.left + 'px',
        top: this.transStyle.top + 'px',
        right: this.transStyle.right + 'px',
        videoAdress: this.transStyle.videoAdress,
        loop: this.transStyle.isLoop,
        autoplay: this.transStyle.autoplay
      }
    }
  },
  watch: {
    value: {
      handler(val) {
        this.options = val
      },
      deep: true
    }
  },
  mounted() {
    this.options = this.value
  },
  methods: {}
}
</script>

<style scoped lang="scss">
.container {
  width: 100%;
  height: 100%;
}

video {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
