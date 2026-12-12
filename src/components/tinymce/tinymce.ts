// 插件列表见 https://www.tiny.cloud/docs/tinymce/latest/plugins/ ，仅使用 public/tinymce 自托管的开源插件
export const plugins =
  'preview importcss searchreplace autolink autosave save directionality code visualblocks visualchars fullscreen image link media codesample table charmap pagebreak nonbreaking anchor insertdatetime advlist lists wordcount help emoticons accordion'

// 与 Vben 的 toolbar 保持一致：拷贝自 https://www.tiny.cloud/ 的 Vue 示例，去掉 importword exportword exportpdf | math，并增加最后一组
export const toolbar = [
  'undo redo | accordion accordionremove',
  'blocks fontfamily fontsize | bold italic underline strikethrough',
  'align numlist bullist | link image | table media',
  'lineheight outdent indent | forecolor backcolor removeformat',
  'charmap emoticons | code fullscreen preview | save print',
  'pagebreak anchor codesample | ltr rtl',
  'hr searchreplace alignleft aligncenter alignright blockquote subscript superscript'
].join(' | ')
