import { formatCompactNumber } from "@/lib/utils";
import { Play, ThumbsUp, MessageCircle, Eye, TrendingUp, Copy, Check, Bookmark, Trash2, Sparkles, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import React, { useState } from "react";
import { supabase } from "@/lib/supabase";
import { GoogleGenAI } from "@google/genai";

interface VideoCardProps {
  video: any;
  onSave?: () => void;
  isSaved?: boolean;
  onRemove?: () => void;
}

export const VideoCard: React.FC<VideoCardProps> = ({ video, onSave, isSaved = false, onRemove }) => {
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [opusPrompt, setOpusPrompt] = useState<string | null>(null);
  const [promptCopied, setPromptCopied] = useState(false);
  
  // Handle both raw YouTube API format and our Supabase saved format
  const stats = video.statistics || {
    viewCount: video.view_count,
    likeCount: video.like_count,
    commentCount: 0
  };
  
  const snippet = video.snippet || {
    title: video.title,
    channelTitle: video.channel_title,
    publishedAt: video.published_at,
    description: video.description || "",
    thumbnails: { high: { url: video.thumbnail_url } }
  };
  
  const videoId = video.id?.videoId || video.video_id;
  
  const viewCount = Number(stats.viewCount) || 0;
  const likeCount = Number(stats.likeCount) || 0;
  const commentCount = Number(stats.commentCount) || 0;

  // Engagement rate calculation
  const engagementRate = viewCount > 0 ? ((likeCount + commentCount * 2) / viewCount) * 100 : 0;
  const viralScore = video.viral_score || Math.min(Math.round(engagementRate * 10), 100);

  let scoreColor = "text-gray-400";
  if (viralScore > 70) scoreColor = "text-green-500";
  else if (viralScore > 40) scoreColor = "text-yellow-500";

  const handleCopyLink = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `https://www.youtube.com/watch?v=${videoId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyPrompt = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (opusPrompt) {
      navigator.clipboard.writeText(opusPrompt);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 2000);
    }
  };

  const handleGeneratePrompt = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (generating) return;
    
    setGenerating(true);
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        alert("GEMINI_API_KEY não configurada.");
        return;
      }

      const ai = new GoogleGenAI({ apiKey });
      const model = ai.models;

      const prompt = `
        Atue como um estrategista de conteúdo viral.
        Analise o título e descrição deste vídeo do YouTube e crie um prompt OTIMIZADO para ser usado no Opus Clip (ou ferramentas similares de IA).
        
        O objetivo é encontrar os momentos de maior retenção, ganchos virais e conselhos práticos sobre sucesso, mentalidade e riqueza.
        
        Título do Vídeo: ${snippet.title}
        Descrição: ${snippet.description?.slice(0, 500)}...
        
        Saída desejada: Apenas o texto do prompt para o Opus Clip, em português, curto e direto (máximo 2 frases).
        Exemplo de estilo: "Encontre momentos de alta energia onde ele fala sobre X, focando em conselhos acionáveis e histórias emocionantes."
      `;

      const result = await model.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt
      });
      const text = result.text;
      setOpusPrompt(text?.trim() || "Não foi possível gerar o prompt.");
    } catch (error) {
      console.error("Erro ao gerar prompt:", error);
      alert("Erro ao gerar prompt com IA.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (saving) return;
    setSaving(true);

    try {
      if (isSaved && onRemove) {
        await onRemove();
      } else if (!isSaved && onSave) {
        const { error } = await supabase.from('saved_videos').insert({
          video_id: videoId,
          title: snippet.title,
          channel_title: snippet.channelTitle,
          thumbnail_url: snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url,
          published_at: snippet.publishedAt,
          view_count: viewCount,
          like_count: likeCount,
          viral_score: viralScore
        });

        if (error) throw error;
        onSave();
      }
    } catch (err) {
      console.error("Error saving/removing video:", err);
      alert("Erro ao salvar/remover vídeo. Verifique a configuração do Supabase.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="group bg-[#141414] border border-white/5 rounded-xl overflow-hidden hover:border-yellow-500/30 transition-all duration-300 flex flex-col h-full relative">
      {/* Thumbnail */}
      <div className="relative aspect-video overflow-hidden">
        <img
          src={snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url}
          alt={snippet.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 backdrop-blur-sm">
          <a
            href={`https://www.youtube.com/watch?v=${videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 bg-white text-black rounded-full hover:scale-110 transition-transform"
            title="Assistir no YouTube"
          >
            <Play fill="currentColor" className="w-6 h-6" />
          </a>
          <button
            onClick={handleCopyLink}
            className="p-3 bg-white/10 text-white rounded-full hover:bg-white/20 hover:scale-110 transition-transform backdrop-blur-md"
            title="Copiar Link"
          >
            {copied ? <Check className="w-6 h-6 text-green-400" /> : <Copy className="w-6 h-6" />}
          </button>
          
          <button
            onClick={handleSave}
            className={`p-3 rounded-full hover:scale-110 transition-transform backdrop-blur-md ${isSaved ? 'bg-yellow-500 text-black' : 'bg-white/10 text-white hover:bg-white/20'}`}
            title={isSaved ? "Remover dos Salvos" : "Salvar Vídeo"}
          >
            {isSaved ? <Trash2 className="w-6 h-6" /> : <Bookmark className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex justify-between items-start gap-2 mb-2">
          <h3 className="text-white font-medium line-clamp-2 leading-tight group-hover:text-yellow-500 transition-colors" title={snippet.title}>
            {snippet.title}
          </h3>
        </div>
        
        <p className="text-gray-500 text-xs mb-4">
          {snippet.channelTitle} • {formatDistanceToNow(new Date(snippet.publishedAt), { addSuffix: true, locale: ptBR })}
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2 mt-auto bg-[#0a0a0a] rounded-lg p-3 border border-white/5">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="flex items-center gap-1 text-gray-400 mb-1">
              <Eye className="w-3 h-3" />
              <span className="text-[10px] uppercase tracking-wider">Views</span>
            </div>
            <span className="text-white font-mono text-sm">{formatCompactNumber(viewCount)}</span>
          </div>
          
          <div className="flex flex-col items-center justify-center text-center border-l border-white/5">
            <div className="flex items-center gap-1 text-gray-400 mb-1">
              <ThumbsUp className="w-3 h-3" />
              <span className="text-[10px] uppercase tracking-wider">Likes</span>
            </div>
            <span className="text-white font-mono text-sm">{formatCompactNumber(likeCount)}</span>
          </div>

          <div className="flex flex-col items-center justify-center text-center border-l border-white/5">
            <div className="flex items-center gap-1 text-gray-400 mb-1">
              <TrendingUp className="w-3 h-3" />
              <span className="text-[10px] uppercase tracking-wider">Score</span>
            </div>
            <span className={`font-mono text-sm font-bold ${scoreColor}`}>{viralScore}</span>
          </div>
        </div>

        {/* AI Prompt Generator */}
        <div className="mt-4 pt-3 border-t border-white/5">
          {!opusPrompt ? (
            <button
              onClick={handleGeneratePrompt}
              disabled={generating}
              className="w-full flex items-center justify-center gap-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 text-xs font-medium py-2 rounded-lg transition-colors border border-purple-500/20"
            >
              {generating ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Gerando Prompt...
                </>
              ) : (
                <>
                  <Sparkles className="w-3 h-3" />
                  Gerar Prompt Opus Clip
                </>
              )}
            </button>
          ) : (
            <div className="bg-[#1a1a1a] rounded-lg p-3 border border-purple-500/30 relative group/prompt">
              <p className="text-[10px] text-gray-400 mb-1 uppercase tracking-wider font-bold text-purple-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Prompt Opus Clip
              </p>
              <p className="text-xs text-gray-300 italic leading-relaxed pr-6">
                "{opusPrompt}"
              </p>
              <button
                onClick={handleCopyPrompt}
                className="absolute top-2 right-2 p-1.5 text-gray-400 hover:text-white bg-black/50 hover:bg-black/80 rounded-md transition-colors"
                title="Copiar Prompt"
              >
                {promptCopied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          )}
        </div>
        
        <div className="mt-4 pt-3 border-t border-white/5 flex justify-between items-center">
             <span className="text-[10px] text-gray-600 uppercase tracking-widest font-semibold">Potencial Viral</span>
             <div className="flex gap-1">
                {[1,2,3,4,5].map(i => (
                    <div key={i} className={`w-1.5 h-1.5 rounded-full ${i <= viralScore / 20 ? 'bg-yellow-500' : 'bg-gray-800'}`} />
                ))}
             </div>
        </div>
      </div>
    </div>
  );
}
