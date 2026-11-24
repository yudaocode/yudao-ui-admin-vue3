/**
  撤销重做功能
 * @Author: eyas66
 * @Mail: 33955341@qq.com
 * @Date: 2021-12-13 10:09:23
 * @Last Modified by:   eyas66
 * @Last Modified time: 2021-12-13 10:09:23
 */
// TODO @AI：适合抽到全局，作为 utils 么？DONE：不抽，只有设计器在用（composables/useLayer.ts）。V0 评估过 @vueuse/core 的 useRefHistory，没有替换：这里把相隔不到 100ms 的变化合成一条、存 JSON 字符串、最多 2000 条，首条记录不能撤销，粒度和时机都对不上
export class Revoke {
    // 历史记录
    recordList: string[] = [];

    // 撤销记录，用于重做
    redoList: string[] = [];

    // 当前记录用currentRecord变量暂时存储，当用户修改时，再存放到recordList
    currentRecord: string | null = null;

    // 上次插入数据时间
    time = 0;

    /** 插入历史记录；与上次间隔小于 100ms 时只替换当前记录并返回 false */
    push(record: unknown): boolean {
        const nowTime = Date.now();
        // 防止重复添加：间隔小于 100ms 时只替换当前记录
        if (this.time + 100 > nowTime) {
            this.currentRecord = JSON.stringify(record);
            return false;
        }

        this.time = nowTime;

        // 判断之前是否已经存在 currentRecord 记录，有则存储到 recordList
        if (this.currentRecord) {
            this.recordList.push(this.currentRecord);
            // 增加记录后清空重做记录
            this.redoList.splice(0, this.redoList.length);
        }

        // 将json转成字符串存储
        this.currentRecord = JSON.stringify(record);

        // 最多存储 2000 条，超过则删除最早的
        if (this.recordList.length > 2000) {
            this.recordList.shift();
        }

        return true;
    }

    /** 撤销：返回上一条记录，没有可撤销的记录时返回 false */
    undo(): unknown[] | false {
        // recordList 里总会多出一条初始记录，长度为 1 时视为没有可撤销的记录
        if (this.recordList.length === 1 ) {
            return false;
        }
        const record = this.recordList.pop();

        // 当前记录放入重做记录
        if (this.currentRecord) {
            this.redoList.push(this.currentRecord);
        }
        // 丢弃当前记录，防止重复添加
        this.currentRecord = null;
        // 返回撤销的记录（recordList 为空时 record 是 undefined，JSON.parse 照旧抛错）
        return JSON.parse(record as string);
    }

    /** 重做：返回最近撤销的记录，没有时返回 false */
    redo(): unknown[] | false {
        // 没有重做记录
        if (this.redoList.length === 0) {
            return false;
        }
        const record = this.redoList.pop();
        // 当前记录放回历史记录
        if (this.currentRecord) {
            this.recordList.push(this.currentRecord);
        }
        // 丢弃当前记录，防止重复添加
        this.currentRecord = null;

        return JSON.parse(record as string);
    }
}
