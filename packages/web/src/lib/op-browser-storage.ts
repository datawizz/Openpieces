export class OpStorage {
  private static instance: Storage;
  private constructor(value: Storage) {
    OpStorage.instance = value;
  }
  static getInstance() {
    if (!OpStorage.instance) {
      OpStorage.instance = window.localStorage;
    }
    return OpStorage.instance;
  }
  static setInstanceToSessionStorage() {
    OpStorage.instance = window.sessionStorage;
  }
}
