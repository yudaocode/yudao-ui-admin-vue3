/** 条码格式枚举（对应后端 MES BarcodeFormatEnum） */
export enum BarcodeFormatEnum {
  QR_CODE = 1, // 二维码
  EAN13 = 2, // EAN13 商品条码
  CODE39 = 3, // CODE39 工业条码
  UPC_A = 4 // UPC-A 美国商品码
}

export const BARCODE_FORMAT_MAP: Record<BarcodeFormatEnum, string> = {
  [BarcodeFormatEnum.QR_CODE]: 'QR_CODE',
  [BarcodeFormatEnum.EAN13]: 'EAN13',
  [BarcodeFormatEnum.CODE39]: 'CODE39',
  [BarcodeFormatEnum.UPC_A]: 'UPC_A'
} // 条码格式映射表（枚举值 -> JsBarcode 格式名）
