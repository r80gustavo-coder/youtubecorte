/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { SearchBar } from "@/components/SearchBar";
import { VideoCard } from "@/components/VideoCard";
import { LayoutGrid, AlertCircle, Zap, Search, Bookmark } from "lucide-react";
import axios from "axios";
import { supabase } from "@/lib/supabase";

export default function App() {
  const [query, setQuery] = useState("Pablo Marçal Mindset");
  const [videos, setVideos] = useState<any[]>([]);
  const [savedVideos, setSavedVideos] = useState<any[]>([]);
  const [view, setView] = useState<"search" | "saved">("search");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    order: "viewCount",
    duration: "medium",
  });

  const [debugInfo, setDebugInfo] = useState<any>(null);

  useEffect(() => {
    fetchSavedVideos();
  }, [view]);

  const fetchSavedVideos = async () => {
    const { data } = await supabase.from('saved_videos').select('*').order('created_at', { ascending: false });
    if (data) setSavedVideos(data);
  };

  const testConnection = async () => {
    try {
      const response = await axios.get("/api/debug");
      setDebugInfo(response.data);
      if (!response.data.apiKeyConfigured) {
        setError("CRÍTICO: A chave YOUTUBE_API_KEY não foi encontrada no servidor.");
      } else {
        setError("");
        alert(`Conexão OK! Chave encontrada: ${response.data.apiKeyPrefix}`);
      }
    } catch (err) {
      setError("Falha ao testar conexão com o servidor.");
    }
  };

  const searchVideos = async () => {
    setLoading(true);
    setError("");
    setDebugInfo(null);
    setView("search");
    try {
      // Use the local proxy which mirrors the Vercel API structure
      // In production (Vercel), this path /api/youtube/search works automatically via file-based routing
      // In local (AI Studio), server.ts handles this path
      const response = await axios.get(import.meta.env.PROD ? "/api/search" : "/api/youtube/search", {
        params: {
          q: query,
          order: filters.order,
          videoDuration: filters.duration,
        },
      });
      
      if (response.data.error) {
         setError(response.data.details || "Erro ao buscar vídeos.");
      } else {
         setVideos(response.data.items || []);
      }
    } catch (err: any) {
      console.error(err);
      const errorData = err.response?.data;
      const errorMessage = errorData?.details || errorData?.error || err.message || "Falha ao conectar com o servidor.";
      setError(errorMessage);
      
      // Auto-fetch debug info on error
      if (!import.meta.env.PROD) testConnection();
    } finally {
      setLoading(false);
    }
  };

  const presets = [
    "Pablo Marçal Riqueza",
    "Tiago Brunet Sabedoria",
    "Paulo Vieira Alta Performance",
    "Joel Jota Sucesso",
    "Flávio Augusto Empreendedorismo"
  ];

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-yellow-500/30">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#0a0a0a]/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView("search")}>
            <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-yellow-700 rounded-lg flex items-center justify-center shadow-lg shadow-yellow-900/20">
              <Zap className="text-white w-6 h-6 fill-current" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">ViralCuts <span className="text-yellow-500">Finder</span></h1>
              <p className="text-[10px] text-gray-500 uppercase tracking-widest font-medium">Ferramenta de Mineração de Cortes</p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-sm text-gray-400">
            <span 
              onClick={() => setView("search")}
              className={`hover:text-white cursor-pointer transition-colors ${view === "search" ? "text-white font-bold" : ""}`}
            >
              Dashboard
            </span>
            <span 
              onClick={() => setView("saved")}
              className={`hover:text-white cursor-pointer transition-colors flex items-center gap-2 ${view === "saved" ? "text-white font-bold" : ""}`}
            >
              <Bookmark className="w-4 h-4" />
              Salvos ({savedVideos.length})
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {view === "search" ? (
          <>
            {/* Hero / Search Section */}
            <div className="flex flex-col items-center justify-center mb-16 space-y-8">
              <div className="text-center space-y-4 max-w-2xl">
                <h2 className="text-4xl md:text-5xl font-bold tracking-tight">
                  Encontre o próximo <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-600">viral</span>.
                </h2>
                <p className="text-gray-400 text-lg">
                  Busque vídeos de alta retenção para criar cortes milionários.
                </p>
              </div>

              <SearchBar
                query={query}
                setQuery={setQuery}
                onSearch={searchVideos}
                loading={loading}
                filters={filters}
                setFilters={setFilters}
              />

              {/* Presets */}
              <div className="flex flex-wrap justify-center gap-2">
                {presets.map((preset) => (
                  <button
                    key={preset}
                    onClick={() => {
                      setQuery(preset);
                    }}
                    className="text-xs font-medium px-3 py-1.5 rounded-full border border-white/10 hover:border-yellow-500/50 hover:text-yellow-500 transition-colors bg-[#1a1a1a] text-gray-400"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Results Section */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-xl mb-8 max-w-3xl mx-auto">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-6 h-6 flex-shrink-0 mt-1" />
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-red-300 mb-2">Erro na Busca</h3>
                    <p className="text-white mb-4">{error}</p>
                    
                    {debugInfo && (
                      <div className="bg-black/50 p-4 rounded-lg text-xs font-mono text-gray-400 overflow-x-auto">
                        <p className="font-bold text-gray-300 mb-2">Diagnóstico do Servidor:</p>
                        <pre>{JSON.stringify(debugInfo, null, 2)}</pre>
                        <div className="mt-4 p-2 bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 rounded">
                          <strong>Dica:</strong> Se "apiKeyConfigured" for false, adicione <code>YOUTUBE_API_KEY</code> nos Segredos (Secrets) do AI Studio.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {videos.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold flex items-center gap-2">
                    <LayoutGrid className="w-5 h-5 text-yellow-500" />
                    Resultados Encontrados
                  </h3>
                  <span className="text-sm text-gray-500">{videos.length} vídeos analisados</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {videos.map((video) => (
                    <VideoCard 
                      key={video.id.videoId} 
                      video={video} 
                      onSave={fetchSavedVideos}
                      isSaved={savedVideos.some(v => v.video_id === video.id.videoId)}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-bold flex items-center gap-3">
                <Bookmark className="w-8 h-8 text-yellow-500" />
                Vídeos Salvos
              </h2>
            </div>

            {savedVideos.length === 0 ? (
              <div className="text-center py-20 border border-dashed border-white/10 rounded-2xl bg-[#0a0a0a]">
                <Bookmark className="w-12 h-12 text-gray-700 mx-auto mb-4" />
                <h3 className="text-xl font-medium text-gray-300">Sua coleção está vazia</h3>
                <p className="text-gray-500 mt-2">Salve vídeos interessantes para analisar depois.</p>
                <button 
                  onClick={() => setView("search")}
                  className="mt-6 text-yellow-500 hover:text-yellow-400 font-medium"
                >
                  Voltar para a busca
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {savedVideos.map((video) => (
                  <VideoCard 
                    key={video.id} 
                    video={video} 
                    isSaved={true}
                    onRemove={async () => {
                      await supabase.from('saved_videos').delete().eq('id', video.id);
                      fetchSavedVideos();
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>
      
      <footer className="border-t border-white/5 py-8 mt-20 text-center text-gray-600 text-sm">
        <p>© 2026 ViralCuts Finder. Feito para criadores de elite.</p>
      </footer>
    </div>
  );
}



