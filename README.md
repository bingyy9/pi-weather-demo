# Pi 天气查询插件 Demo

一个 TypeScript 扩展示例。`extension.ts` 注册斜杠命令和模型工具，两者共用 `weather.ts` 的查询逻辑。不需要 npm install、不改全局配置。天气查询使用 Open-Meteo 的公开非商业 API，不需要天气 API Key。

## 运行

```bash
git clone https://github.com/bingyy9/pi-weather-demo.git
cd pi-weather-demo
pi --no-extensions -e ./extension.ts
```

在 Pi 里输入 `/weather 上海`，直接看到天气状况、气温、体感、湿度、风速和当地有效时间，不发起模型请求。也可以问「帮我查一下杭州现在的天气」，让模型走 `get_weather` 工具；这个入口仍需要正常配置 Pi 模型。

城市搜索支持中文和英文，默认取服务返回的第一项，并显示匹配到的地区。遇到重名可用逗号加省份或国家，例如 `/weather Paris, France`。没有结果时也可以试试英文名。

## 可选：查看模型 API 请求体

```bash
pi --no-session --no-extensions --no-skills --no-context-files \
  -e ./extension.ts -e ./capture-provider.ts --print '查询上海的天气'
```

`capture-provider.ts` 通过 `before_provider_request` 将发送前的请求体写入 `logs/weather-api-*/`，不会记录认证请求头。请求体仍可能包含系统提示、对话和工具结果，**只在本地查看，不要分享原始文件**。原始采集目录由 `.gitignore` 排除；仓库提供 [logs/samples/](logs/samples/) 中的学习样例。

架构和调用流程见 [技术架构入门.html](技术架构入门.html)。

## 数据与边界

- 使用 [Open-Meteo 地理编码](https://open-meteo.com/en/docs/geocoding-api) 和[天气 API](https://open-meteo.com/en/docs)。仅发送输入的地名和匹配到的坐标，不读取设备位置。
- 数据是模型给出的当前天气条件，并非现场观测；这个 Demo 不查未来天气。两次请求共用 10 秒超时，网络出错不会编造天气。
