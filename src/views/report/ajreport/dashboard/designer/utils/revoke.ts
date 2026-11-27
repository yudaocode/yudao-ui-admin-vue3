/**
  撤销重做功能
 * @Author: eyas66
 * @Mail: 33955341@qq.com
 * @Date: 2021-12-13 10:09:23
 * @Last Modified by:   eyas66
 * @Last Modified time: 2021-12-13 10:09:23
 */
export class Revoke {
    // 历史记录
    recordList: string[] = [];

    // 撤销记录，用于重做
    redoList: string[] = [];

    // 当前记录用currentRecord变量暂时存储，当用户修改时，再存放到recordList
    currentRecord: string | null = null;

    // 上次插入数据时间
    time = 0;

    /**
     * 插入历史记录；与上次间隔小于 100ms 时只替换当前记录并返回 false。
     * separate 为 true 时（设计器整组拖动松手）作为独立的一步：与当前记录相同时不插入；不与前一次合并，下一次插入也不与它合并
     */
    push(record: unknown, separate = false): boolean {
        const nowTime = Date.now();
        if (separate && JSON.stringify(record) === this.currentRecord) {
            return false;
        }
        // 防止重复添加：间隔小于 100ms 时只替换当前记录
        if (!separate && this.time + 100 > nowTime) {
            this.currentRecord = JSON.stringify(record);
            return false;
        }

        this.time = separate ? 0 : nowTime;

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

    /**
     * 清空历史：下一次 push 的记录作为起点（不可再撤销到它之前）。
     * 设计器首次载入大屏时调用，载入前的空画布不进历史，否则它是否成为一条记录取决于载入快慢（100ms 合并）
     */
    reset(): void {
        this.recordList = [];
        this.redoList = [];
        this.currentRecord = null;
        this.time = 0;
    }

    /** 撤销：返回上一条记录，没有可撤销的记录时返回 false */
    undo(): unknown[] | false {
        // 起点（载入的大屏）在 currentRecord 里，第一次修改后 recordList 才有记录；为空时没有可撤销的记录
        if (this.recordList.length === 0) {
            return false;
        }
        const record = this.recordList.pop();

        // 当前记录放入重做记录
        if (this.currentRecord) {
            this.redoList.push(this.currentRecord);
        }
        // 丢弃当前记录，防止重复添加
        this.currentRecord = null;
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
