# 上海天气查询日志样例

- `shanghai-weather-request.md`：第一次模型认证失败、第二次天气查询成功的可读时间线。
- `shanghai-weather-request.jsonl`：同一次会话的 Pi 事件，包含工具调用、结果、耗时与 token 用量。
- `weather-api/request-01.json`、`request-02.json`：另一次复跑的模型 API 请求体（学习用脱敏副本），所以时间和气温与上面的会话日志不同。未采集认证请求头；系统指令正文已替换为占位符，缓存 key 已统一替换为示例值。

对照 `input[0].tools` 看工具声明，在第二份请求的 `input` 末尾看 `function_call` 和 `function_call_output`。两份请求保留同一个示例 `prompt_cache_key`，且第二份请求保留第一份的 `input` 前缀；仅看请求体不能确定实际缓存命中率。
