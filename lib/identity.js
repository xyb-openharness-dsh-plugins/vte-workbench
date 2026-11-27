/**
 * 身份常量：插件 id、API 前缀、数据根目录名、UI 入口（肿瘤相关静脉血栓栓塞症 · 小栓宝 VtePal · CX-007）。
 * `PLUGIN_ID` 必须与 cordis.patch.yml 的 insert id 一致（vte-main）。
 * `API_PREFIX` 必须为包名 slug（vte-workbench）子串，保证路由同源不碰撞。
 */
export const PLUGIN_ID = 'vte-main'
export const PACKAGE_NAME = '@xyb-community/vte-workbench'
export const API_PREFIX = 'vte'
export const HOME_DIR = 'vte'
export const DB_FILE = 'vte_workbench.sqlite'
export const UI_ENTRY = 'index.html'
export const DEV_PORT = 7864
