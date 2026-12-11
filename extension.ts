import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { formatWeather, lookupWeather } from "./weather.ts";

export default function weatherExtension(pi: ExtensionAPI) {
  pi.registerCommand("weather", {
    description: "查询当前天气，例如 /weather 上海",
    async handler(args, ctx) {
      if (!ctx.hasUI) return;
      if (!args.trim()) {
        ctx.ui.notify("用法：/weather <城市>，例如 /weather 上海", "info");
        return;
      }
      ctx.ui.setStatus("weather-demo", "正在查询天气…");
      try {
        const weather = await lookupWeather(args, ctx.signal);
        ctx.ui.notify(formatWeather(weather), "info");
      } catch (error) {
        ctx.ui.notify(error instanceof Error ? error.message : "天气查询失败。", "error");
      } finally {
        ctx.ui.setStatus("weather-demo", undefined);
      }
    },
  });

  pi.registerTool({
    name: "get_weather",
    label: "天气查询",
    description: "Get current, model-derived weather by city from Open-Meteo. For ambiguous names, include the country or region after a comma. Does not provide forecasts.",
    parameters: Type.Object({ city: Type.String({ minLength: 2, maxLength: 100 }) }),
    async execute(_id, { city }, signal) {
      const weather = await lookupWeather(city, signal);
      return {
        content: [{ type: "text", text: formatWeather(weather) }],
        details: weather,
      };
    },
  });
}
