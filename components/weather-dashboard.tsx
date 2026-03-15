'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, MapPin, Wind, Droplets, Eye, Gauge, 
  Sun, Cloud, CloudRain, CloudLightning, CloudSnow, 
  CloudDrizzle, Moon, CloudFog, Loader2, Navigation, Sparkles, Bot,
  ThermometerSun, Activity, Leaf, AlertTriangle, Map as MapIcon, Compass,
  Umbrella, Shirt, Maximize, X, CalendarDays, Clock
} from 'lucide-react';
import { format, parseISO, isSameDay } from 'date-fns';
import { tr } from 'date-fns/locale';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { GoogleGenAI, Type } from '@google/genai';

const API_KEY = 'aee9368ab4b3e538bec75d39005eccf3';
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

interface WeatherData {
  current: any;
  forecast: any;
  aqi: any;
  uv: number;
  locationDetails: string;
}

interface AiReport {
  nowcasting: string;
  pollen: string;
  clothing: string;
  alerts: string;
}

const getWeatherIcon = (code: string, size = 24, className = "") => {
  switch (code) {
    case '01d': return <Sun size={size} className={`text-yellow-400 ${className}`} />;
    case '01n': return <Moon size={size} className={`text-blue-200 ${className}`} />;
    case '02d': 
    case '02n':
    case '03d':
    case '03n':
    case '04d':
    case '04n': return <Cloud size={size} className={`text-gray-300 ${className}`} />;
    case '09d':
    case '09n': return <CloudDrizzle size={size} className={`text-blue-400 ${className}`} />;
    case '10d':
    case '10n': return <CloudRain size={size} className={`text-blue-500 ${className}`} />;
    case '11d':
    case '11n': return <CloudLightning size={size} className={`text-purple-400 ${className}`} />;
    case '13d':
    case '13n': return <CloudSnow size={size} className={`text-white ${className}`} />;
    case '50d':
    case '50n': return <CloudFog size={size} className={`text-gray-400 ${className}`} />;
    default: return <Sun size={size} className={`text-yellow-400 ${className}`} />;
  }
};

const getVideoBackground = (code: string) => {
  if (code.includes('n')) {
    if (code.includes('01') || code.includes('02')) return 'https://assets.mixkit.co/videos/preview/mixkit-stars-in-space-1610-large.mp4';
    if (code.includes('09') || code.includes('10')) return 'https://assets.mixkit.co/videos/preview/mixkit-rain-falling-on-the-background-of-a-window-3165-large.mp4';
    if (code.includes('11')) return 'https://assets.mixkit.co/videos/preview/mixkit-lightning-strike-in-the-night-sky-24131-large.mp4';
    if (code.includes('13')) return 'https://assets.mixkit.co/videos/preview/mixkit-winter-forest-with-snow-falling-397-large.mp4';
    return 'https://assets.mixkit.co/videos/preview/mixkit-night-sky-with-stars-and-clouds-time-lapse-9734-large.mp4';
  }
  
  switch (code.slice(0, 2)) {
    case '01': return 'https://assets.mixkit.co/videos/preview/mixkit-clouds-and-blue-sky-2408-large.mp4';
    case '02':
    case '03':
    case '04': return 'https://assets.mixkit.co/videos/preview/mixkit-white-clouds-in-the-blue-sky-time-lapse-9740-large.mp4';
    case '09':
    case '10': return 'https://assets.mixkit.co/videos/preview/mixkit-rain-falling-on-the-background-of-a-window-3165-large.mp4';
    case '11': return 'https://assets.mixkit.co/videos/preview/mixkit-lightning-strike-in-the-night-sky-24131-large.mp4';
    case '13': return 'https://assets.mixkit.co/videos/preview/mixkit-winter-forest-with-snow-falling-397-large.mp4';
    case '50': return 'https://assets.mixkit.co/videos/preview/mixkit-fog-over-the-water-in-the-morning-time-lapse-9739-large.mp4';
    default: return 'https://assets.mixkit.co/videos/preview/mixkit-clouds-and-blue-sky-2408-large.mp4';
  }
};

const calculateDewPoint = (t: number, rh: number) => {
  const a = 17.27;
  const b = 237.7;
  const alpha = ((a * t) / (b + t)) + Math.log(rh / 100.0);
  return (b * alpha) / (a - alpha);
};

const calculateCloudCeiling = (t: number, td: number) => {
  return Math.max(0, (t - td) * 125);
};

const getAqiInfo = (aqi: number) => {
  switch(aqi) {
    case 1: return { text: 'İyi', color: 'text-green-400', bg: 'bg-green-400/20', border: 'border-green-400/30' };
    case 2: return { text: 'Adil', color: 'text-yellow-400', bg: 'bg-yellow-400/20', border: 'border-yellow-400/30' };
    case 3: return { text: 'Orta', color: 'text-orange-400', bg: 'bg-orange-400/20', border: 'border-orange-400/30' };
    case 4: return { text: 'Kötü', color: 'text-red-400', bg: 'bg-red-400/20', border: 'border-red-400/30' };
    case 5: return { text: 'Çok Kötü', color: 'text-purple-400', bg: 'bg-purple-400/20', border: 'border-purple-400/30' };
    default: return { text: 'Bilinmiyor', color: 'text-gray-400', bg: 'bg-gray-400/20', border: 'border-gray-400/30' };
  }
};

const getUvInfo = (uv: number) => {
  if (uv <= 2) return { text: 'Düşük', color: 'text-green-400' };
  if (uv <= 5) return { text: 'Orta', color: 'text-yellow-400' };
  if (uv <= 7) return { text: 'Yüksek', color: 'text-orange-400' };
  if (uv <= 10) return { text: 'Çok Yüksek', color: 'text-red-400' };
  return { text: 'Aşırı', color: 'text-purple-400' };
};

export default function WeatherDashboard() {
  const [searchInput, setSearchInput] = useState('');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [aiReport, setAiReport] = useState<AiReport | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [isRadarFullscreen, setIsRadarFullscreen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const generateAIReport = async (currentWeather: any, locationName: string) => {
    try {
      setAiLoading(true);
      const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
      if (!apiKey) {
        setAiLoading(false);
        return;
      }
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Şu anki hava durumu: ${locationName} için ${Math.round(currentWeather.main.temp)} derece, ${currentWeather.weather[0].description}. Rüzgar: ${currentWeather.wind.speed} m/s, Nem: %${currentWeather.main.humidity}.
      Aşağıdaki 4 konuda SADECE TEK BİR KISA CÜMLE (maksimum 10-15 kelime) ile özet bilgi ver. Asla uzun paragraf yazma:
      1. Nowcasting (Önümüzdeki birkaç saat)
      2. Polen & Alerji
      3. Giyim Önerisi
      4. Ekstrem Uyarılar`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              nowcasting: { type: Type.STRING, description: "Tek cümlelik kısa nowcasting tahmini" },
              pollen: { type: Type.STRING, description: "Tek cümlelik kısa polen ve alerji durumu" },
              clothing: { type: Type.STRING, description: "Tek cümlelik kısa giyim önerisi" },
              alerts: { type: Type.STRING, description: "Tek cümlelik kısa ekstrem olay riski ve uyarılar" }
            },
            required: ["nowcasting", "pollen", "clothing", "alerts"]
          }
        }
      });
      
      if (response.text) {
        setAiReport(JSON.parse(response.text));
      }
    } catch (err) {
      console.error('AI Report Error:', err);
    } finally {
      setAiLoading(false);
    }
  };

  const fetchAllData = async (lat: number, lon: number, searchCity?: string) => {
    setLoading(true);
    setError('');
    try {
      const weatherUrl = searchCity 
        ? `${BASE_URL}/weather?q=${searchCity}&appid=${API_KEY}&units=metric&lang=tr`
        : `${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=tr`;
        
      const currentRes = await fetch(weatherUrl);
      if (!currentRes.ok) throw new Error('Şehir bulunamadı');
      const current = await currentRes.json();
      
      const actualLat = current.coord.lat;
      const actualLon = current.coord.lon;

      const [forecastRes, aqiRes, uvRes, geoRes] = await Promise.all([
        fetch(`${BASE_URL}/forecast?lat=${actualLat}&lon=${actualLon}&appid=${API_KEY}&units=metric&lang=tr`),
        fetch(`${BASE_URL}/air_pollution?lat=${actualLat}&lon=${actualLon}&appid=${API_KEY}`),
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${actualLat}&longitude=${actualLon}&current=uv_index`),
        fetch(`https://api.openweathermap.org/geo/1.0/reverse?lat=${actualLat}&lon=${actualLon}&limit=1&appid=${API_KEY}`)
      ]);

      const forecast = await forecastRes.json();
      const aqiData = await aqiRes.json();
      const uvData = await uvRes.json();
      const geoData = await geoRes.json();

      const locationDetails = geoData && geoData.length > 0 
        ? `${geoData[0].name}${geoData[0].local_names?.tr ? ` (${geoData[0].local_names.tr})` : ''}, ${geoData[0].country}`
        : current.name;

      setWeather({ 
        current, 
        forecast, 
        aqi: aqiData.list[0], 
        uv: uvData.current?.uv_index || 0,
        locationDetails
      });
      
      generateAIReport(current, locationDetails);
    } catch (err: any) {
      setError(err.message || 'Bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleLocateMe = () => {
    if (navigator.geolocation) {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchAllData(position.coords.latitude, position.coords.longitude);
        },
        (error) => {
          console.error(error);
          setError('Konum izni reddedildi. Lütfen manuel arama yapın.');
          setLoading(false);
        }
      );
    } else {
      setError('Tarayıcınız konum özelliğini desteklemiyor.');
    }
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => fetchAllData(position.coords.latitude, position.coords.longitude),
        () => fetchAllData(41.0082, 28.9784, 'Istanbul')
      );
    } else {
      fetchAllData(41.0082, 28.9784, 'Istanbul');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const weatherIcon = weather?.current?.weather?.[0]?.icon;

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.load();
    }
  }, [weatherIcon]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      fetchAllData(0, 0, searchInput.trim());
      setSearchInput('');
    }
  };

  if (loading && !weather) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 text-white">
        <motion.div animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }} transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}>
          <Sun className="w-16 h-16 text-yellow-400 mb-6" />
        </motion.div>
        <h2 className="text-2xl font-semibold tracking-tight animate-pulse">Hava Durumu Yükleniyor...</h2>
        <p className="text-slate-400 mt-2">Mikro-yerel veriler analiz ediliyor...</p>
      </div>
    );
  }

  const videoSrc = weather ? getVideoBackground(weather.current.weather[0].icon) : '';
  
  // Forecast Data Processing
  const hourlyData = weather?.forecast.list.slice(0, 8) || [];
  const chartData = hourlyData.map((item: any) => ({
    time: format(parseISO(item.dt_txt), 'HH:mm'),
    temp: Math.round(item.main.temp)
  }));

  const dailyForecasts = weather?.forecast.list.reduce((acc: any, item: any) => {
    const date = format(parseISO(item.dt_txt), 'yyyy-MM-dd');
    if (!acc[date]) {
      acc[date] = {
        date,
        minTemp: item.main.temp_min,
        maxTemp: item.main.temp_max,
        icon: item.weather[0].icon,
        description: item.weather[0].description
      };
    } else {
      acc[date].minTemp = Math.min(acc[date].minTemp, item.main.temp_min);
      acc[date].maxTemp = Math.max(acc[date].maxTemp, item.main.temp_max);
    }
    return acc;
  }, {});
  const dailyData = Object.values(dailyForecasts || {}).slice(0, 5);

  const dewPoint = weather ? calculateDewPoint(weather.current.main.temp, weather.current.main.humidity) : 0;
  const cloudCeiling = weather ? calculateCloudCeiling(weather.current.main.temp, dewPoint) : 0;
  const aqiInfo = weather ? getAqiInfo(weather.aqi.main.aqi) : getAqiInfo(1);
  const uvInfo = weather ? getUvInfo(weather.uv) : getUvInfo(0);

  const radarUrl = weather ? `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C&metricWind=m/s&zoom=9&overlay=radar&product=radar&level=surface&lat=${weather.current.coord.lat}&lon=${weather.current.coord.lon}&detailLat=${weather.current.coord.lat}&detailLon=${weather.current.coord.lon}&marker=true` : '';

  return (
    <div className="min-h-screen relative text-white font-sans overflow-y-auto overflow-x-hidden">
      {/* Fullscreen Radar Modal */}
      <AnimatePresence>
        {isRadarFullscreen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl p-4 md:p-8 flex flex-col"
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <MapIcon className="w-6 h-6 text-blue-400" /> Canlı Radar (Tam Ekran)
              </h2>
              <button 
                onClick={() => setIsRadarFullscreen(false)} 
                className="p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors border border-white/20"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 rounded-3xl overflow-hidden border border-white/20 shadow-2xl">
              <iframe src={radarUrl} className="w-full h-full" frameBorder="0"></iframe>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Video Background */}
      {videoSrc && (
        <div className="fixed inset-0 z-[-2]">
          <video ref={videoRef} autoPlay loop muted playsInline className="w-full h-full object-cover">
            <source src={videoSrc} type="video/mp4" />
          </video>
        </div>
      )}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-[4px] z-[-1]" />

      <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 space-y-6 pb-20">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-center gap-4 bg-black/20 p-4 rounded-3xl backdrop-blur-xl border border-white/10">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-xl border border-blue-400/30">
              <CloudRain className="w-8 h-8 text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-blue-200">Hava Durumu Pro</h1>
              <p className="text-xs text-blue-200/70">Mikro-Yerel & Gerçek Zamanlı</p>
            </div>
          </motion.div>

          <div className="w-full md:w-auto flex items-center gap-2">
            <button onClick={handleLocateMe} className="p-3.5 bg-blue-600 hover:bg-blue-500 transition-colors rounded-2xl shadow-lg border border-blue-400/50 flex-shrink-0">
              <Navigation className="w-5 h-5 text-white" />
            </button>
            <form onSubmit={handleSearch} className="w-full relative">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Şehir veya ilçe ara..."
                className="w-full md:w-80 pl-12 pr-4 py-3.5 rounded-2xl bg-black/40 backdrop-blur-xl border border-white/20 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
            </form>
          </div>
        </header>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-100 p-4 rounded-2xl text-center backdrop-blur-md">
            {error}
          </div>
        )}

        {weather && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Column: Current Weather & Advanced Details */}
            <div className="lg:col-span-4 space-y-6">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                  {getWeatherIcon(weather.current.weather[0].icon, 180)}
                </div>
                
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-2 text-blue-300 mb-1">
                        <MapPin className="w-4 h-4" />
                        <span className="text-sm font-medium uppercase tracking-wider">Mikro-Yerel Konum</span>
                      </div>
                      <h2 className="text-2xl md:text-3xl font-bold leading-tight">{weather.locationDetails}</h2>
                    </div>
                  </div>
                  
                  <div className="flex items-end gap-4 mb-6">
                    <h1 className="text-7xl font-black tracking-tighter">{Math.round(weather.current.main.temp)}°</h1>
                    <div className="pb-2">
                      <div className="flex items-center gap-2 text-xl font-medium capitalize text-white/90">
                        {getWeatherIcon(weather.current.weather[0].icon, 24)}
                        {weather.current.weather[0].description}
                      </div>
                      <div className="text-sm text-white/60 mt-1">
                        Hissedilen: <span className="text-white font-semibold">{Math.round(weather.current.main.feels_like)}°</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <MiniDetail icon={<Wind />} label="Rüzgar" value={`${weather.current.wind.speed} m/s`} />
                    <MiniDetail icon={<Droplets />} label="Nem" value={`%${weather.current.main.humidity}`} />
                    <MiniDetail icon={<ThermometerSun />} label="Çiğ Noktası" value={`${dewPoint.toFixed(1)}°`} />
                    <MiniDetail icon={<Eye />} label="Görüş" value={`${(weather.current.visibility / 1000).toFixed(1)} km`} />
                    <MiniDetail icon={<CloudFog />} label="Bulut Tavanı" value={`~${Math.round(cloudCeiling)} m`} />
                    <MiniDetail icon={<Gauge />} label="Basınç" value={`${weather.current.main.pressure} hPa`} />
                  </div>
                </div>
              </motion.div>

              {/* Wind Rose / Direction */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold mb-1 flex items-center gap-2"><Compass className="w-5 h-5 text-blue-400" /> Rüzgar Gülü</h3>
                  <p className="text-sm text-white/60">Yön ve Hamle Hızı</p>
                  <div className="mt-3 text-2xl font-bold">{weather.current.wind.speed} <span className="text-sm font-normal text-white/60">m/s</span></div>
                  {weather.current.wind.gust && <div className="text-sm text-red-300 mt-1">Hamle: {weather.current.wind.gust} m/s</div>}
                </div>
                <div className="relative w-24 h-24 bg-white/5 rounded-full border border-white/10 flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center justify-center text-[10px] text-white/30 font-bold">
                    <span className="absolute top-1">K</span>
                    <span className="absolute bottom-1">G</span>
                    <span className="absolute left-2">B</span>
                    <span className="absolute right-2">D</span>
                  </div>
                  <motion.div 
                    animate={{ rotate: weather.current.wind.deg }} 
                    transition={{ type: "spring", stiffness: 50 }}
                    className="z-10 text-blue-400 drop-shadow-[0_0_8px_rgba(96,165,250,0.8)]"
                  >
                    <Navigation className="w-8 h-8 fill-blue-400" />
                  </motion.div>
                </div>
              </motion.div>
            </div>

            {/* Middle Column: AI Assistant & Health */}
            <div className="lg:col-span-4 space-y-6">
              {/* Smart Alerts (AI) - SHORT DETAILS */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-gradient-to-br from-indigo-900/50 to-purple-900/50 backdrop-blur-2xl border border-indigo-500/30 rounded-3xl p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/20 rounded-full blur-3xl" />
                <h3 className="text-lg font-bold text-indigo-100 mb-4 flex items-center gap-2">
                  <Bot className="w-5 h-5 text-indigo-300" /> Akıllı Asistan (Kısa Özet)
                  {aiLoading && <Loader2 className="w-4 h-4 animate-spin text-indigo-300 ml-auto" />}
                </h3>

                <div className="space-y-3 relative z-10">
                  {aiReport ? (
                    <>
                      <AiCard icon={<CloudRain className="text-blue-300" />} title="Nowcasting" text={aiReport.nowcasting} />
                      <AiCard icon={<Leaf className="text-emerald-300" />} title="Polen & Alerji" text={aiReport.pollen} />
                      <AiCard icon={<Shirt className="text-yellow-300" />} title="Giyim Önerisi" text={aiReport.clothing} />
                      <AiCard icon={<AlertTriangle className="text-red-400" />} title="Ekstrem Uyarılar" text={aiReport.alerts} />
                    </>
                  ) : (
                    <div className="text-indigo-200/60 text-sm text-center py-8">
                      {aiLoading ? 'Kısa özetler hazırlanıyor...' : 'Asistan verisi yüklenemedi.'}
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Health & AQI */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-400" /> Yaşam Kalitesi
                </h3>
                
                <div className="space-y-4">
                  <div className={`p-4 rounded-2xl border ${aqiInfo.border} ${aqiInfo.bg} flex items-center justify-between`}>
                    <div>
                      <div className="text-sm text-white/70 mb-1">Hava Kalitesi (AQI)</div>
                      <div className={`text-xl font-bold ${aqiInfo.color}`}>{aqiInfo.text}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-white/60">PM2.5: <span className="text-white">{weather.aqi.components.pm2_5}</span></div>
                      <div className="text-xs text-white/60">PM10: <span className="text-white">{weather.aqi.components.pm10}</span></div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl border border-white/10 bg-white/5 flex items-center justify-between">
                    <div>
                      <div className="text-sm text-white/70 mb-1">UV Endeksi</div>
                      <div className={`text-xl font-bold ${uvInfo.color}`}>{weather.uv.toFixed(1)} - {uvInfo.text}</div>
                    </div>
                    <Sun className={`w-8 h-8 ${uvInfo.color} opacity-80`} />
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Right Column: Hourly & Daily Forecasts */}
            <div className="lg:col-span-4 space-y-6">
              {/* Hourly Forecast (Horizontal Scroll + Chart) */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-400" /> Saatlik Rapor (24 Saat)
                </h3>
                
                <div className="flex overflow-x-auto pb-4 gap-3 scrollbar-hide snap-x">
                  {hourlyData.map((item: any, index: number) => (
                    <div key={index} className="snap-start flex flex-col items-center justify-between min-w-[70px] bg-white/5 rounded-xl p-3 border border-white/10">
                      <span className="text-xs font-medium text-white/80 mb-2">
                        {format(parseISO(item.dt_txt), 'HH:mm')}
                      </span>
                      {getWeatherIcon(item.weather[0].icon, 28, "my-1 drop-shadow-md")}
                      <span className="text-lg font-bold mt-1">{Math.round(item.main.temp)}°</span>
                    </div>
                  ))}
                </div>

                <div className="h-24 w-full mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#60A5FA" stopOpacity={0.5}/>
                          <stop offset="95%" stopColor="#60A5FA" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="time" hide />
                      <YAxis hide domain={['dataMin - 2', 'dataMax + 2']} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                        itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                        formatter={(value: any) => [`${value}°C`, 'Sıcaklık']}
                        labelStyle={{ display: 'none' }}
                      />
                      <Area type="monotone" dataKey="temp" stroke="#60A5FA" strokeWidth={3} fill="url(#colorTemp)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Daily Forecast (5 Days) */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <CalendarDays className="w-5 h-5 text-purple-400" /> Haftalık Rapor (5 Gün)
                </h3>
                
                <div className="space-y-2">
                  {dailyData.map((item: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all">
                      <div className="flex-1 text-sm font-semibold text-white/90">
                        {isSameDay(parseISO(item.date), new Date()) 
                          ? 'Bugün' 
                          : format(parseISO(item.date), 'EEEE', { locale: tr })}
                      </div>
                      
                      <div className="flex-1 flex items-center justify-center gap-2">
                        {getWeatherIcon(item.icon, 24)}
                      </div>
                      
                      <div className="flex-1 flex justify-end items-center gap-2 font-bold text-sm">
                        <span className="text-white/50">{Math.round(item.minTemp)}°</span>
                        <div className="w-12 h-1.5 rounded-full bg-black/40 overflow-hidden relative">
                          <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-400 to-red-400 opacity-80 w-full" />
                        </div>
                        <span className="text-white">{Math.round(item.maxTemp)}°</span>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Bottom Full Width: Radar */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="lg:col-span-12">
              <div className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-2 overflow-hidden h-[400px] relative group">
                <div className="absolute top-4 left-4 z-10 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 flex items-center gap-2 text-sm font-medium shadow-lg">
                  <MapIcon className="w-4 h-4 text-blue-400" /> Canlı Radar
                </div>
                
                <button 
                  onClick={() => setIsRadarFullscreen(true)}
                  className="absolute top-4 right-4 z-10 bg-black/60 hover:bg-black/80 backdrop-blur-md p-3 rounded-full border border-white/10 text-white transition-colors shadow-lg flex items-center gap-2"
                >
                  <Maximize className="w-4 h-4" />
                  <span className="text-sm font-medium hidden sm:block">Tam Ekran</span>
                </button>

                <iframe 
                  width="100%" 
                  height="100%" 
                  src={radarUrl}
                  frameBorder="0"
                  className="rounded-2xl opacity-90 group-hover:opacity-100 transition-opacity duration-500"
                ></iframe>
              </div>
            </motion.div>

          </div>
        )}
      </div>
    </div>
  );
}

function MiniDetail({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) {
  return (
    <div className="bg-white/5 border border-white/5 rounded-2xl p-3 flex items-center gap-3 hover:bg-white/10 transition-colors">
      <div className="text-white/70">{icon}</div>
      <div>
        <div className="text-[11px] text-white/50 uppercase tracking-wider">{label}</div>
        <div className="text-sm font-bold">{value}</div>
      </div>
    </div>
  );
}

function AiCard({ icon, title, text }: { icon: React.ReactNode, title: string, text: string }) {
  return (
    <div className="bg-black/20 border border-white/5 rounded-2xl p-3 flex gap-3 items-start">
      <div className="mt-0.5">{icon}</div>
      <div>
        <div className="text-xs font-semibold text-indigo-200 mb-0.5">{title}</div>
        <div className="text-xs text-indigo-50/90 leading-relaxed font-medium">{text}</div>
      </div>
    </div>
  );
}
