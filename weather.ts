const codes: Record<number, string> = {
  0: "晴", 1: "大致晴朗", 2: "局部多云", 3: "阴", 45: "雾", 48: "雾凇",
  51: "小毛毛雨", 53: "毛毛雨", 55: "强毛毛雨", 56: "轻微冻毛毛雨", 57: "强冻毛毛雨",
  61: "小雨", 63: "中雨", 65: "大雨", 66: "轻微冻雨", 67: "强冻雨",
  71: "小雪", 73: "中雪", 75: "大雪", 77: "雪粒", 80: "小阵雨", 81: "阵雨",
  82: "强阵雨", 85: "小阵雪", 86: "强阵雪", 95: "雷暴", 96: "雷暴伴小冰雹",
  97: "强雷暴", 99: "雷暴伴大冰雹",
};

function object(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value.replace(/[\x00-\x1f\x7f-\x9f]/g, " ").trim() : "";
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

async function request(endpoint: string, params: Record<string, string>, signal: AbortSignal, fetcher: typeof fetch) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(params).toString();
  try {
    const response = await fetcher(url, { signal, redirect: "error" });
    if (!response.ok) throw new Error(`Open-Meteo 请求失败（HTTP ${response.status}）。`);
    const result: unknown = await response.json().catch(() => {
      throw new Error("Open-Meteo 返回了无法解析的数据。");
    });
    if (object(result).error === true) throw new Error("Open-Meteo 没有接受本次查询。");
    return object(result);
  } catch (error) {
    if (signal.aborted) {
      throw new Error(signal.reason?.name === "TimeoutError" ? "天气查询超时，请稍后重试。" : "天气查询已取消。");
    }
    if (error instanceof TypeError) throw new Error("无法连接 Open-Meteo，请检查网络后重试。");
    throw error;
  }
}

export async function lookupWeather(city: string, signal?: AbortSignal, fetcher = globalThis.fetch) {
  const query = text(city).replaceAll("，", ",");
  if (query.length < 2 || query.length > 100) {
    throw new Error("请输入 2–100 个字符的城市名，例如：/weather 上海。");
  }
  const timeout = AbortSignal.timeout(10_000);
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const geocoding = await request("https://geocoding-api.open-meteo.com/v1/search", {
    name: query, language: "zh", count: "1",
  }, requestSignal, fetcher);
  const place = object(Array.isArray(geocoding.results) ? geocoding.results[0] : undefined);
  if (!text(place.name) || !finite(place.latitude) || !finite(place.longitude)) {
    throw new Error(`没找到「${query}」。可试试英文名，或加上省份/国家。`);
  }
  const data = await request("https://api.open-meteo.com/v1/forecast", {
    latitude: String(place.latitude), longitude: String(place.longitude), timezone: "auto",
    temperature_unit: "celsius", wind_speed_unit: "kmh",
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code",
  }, requestSignal, fetcher);
  const current = object(data.current);
  const { temperature_2m, apparent_temperature, relative_humidity_2m, wind_speed_10m, weather_code } = current;
  const time = text(current.time);
  const timezone = text(data.timezone);
  if (!time || !timezone || !finite(temperature_2m) || !finite(apparent_temperature)
    || !finite(relative_humidity_2m) || !finite(wind_speed_10m) || !finite(weather_code)) {
    throw new Error("Open-Meteo 暂未返回完整的当前天气数据。");
  }
  return {
    location: [...new Set([text(place.name), text(place.admin1), text(place.country)].filter(Boolean))].join(" · "),
    time, timezone, condition: codes[weather_code] ?? `未知天气（WMO ${weather_code}）`,
    temperatureC: temperature_2m, feelsLikeC: apparent_temperature,
    humidityPercent: relative_humidity_2m, windKmh: wind_speed_10m,
  };
}

export function formatWeather(weather: Awaited<ReturnType<typeof lookupWeather>>): string {
  return `${weather.location}：${weather.condition}，${weather.temperatureC} °C（体感 ${weather.feelsLikeC} °C），湿度 ${weather.humidityPercent}%，风速 ${weather.windKmh} km/h。当地 ${weather.time.replace("T", " ")}（${weather.timezone}）｜Open-Meteo 模型数据`;
}
