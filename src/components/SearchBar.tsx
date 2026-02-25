import { cn } from "@/lib/utils";
import { Search, Filter, TrendingUp, Clock, Calendar } from "lucide-react";

interface SearchBarProps {
  query: string;
  setQuery: (q: string) => void;
  onSearch: () => void;
  loading: boolean;
  filters: {
    order: string;
    duration: string;
  };
  setFilters: (f: any) => void;
}

export function SearchBar({ query, setQuery, onSearch, loading, filters, setFilters }: SearchBarProps) {
  return (
    <div className="w-full max-w-4xl mx-auto space-y-4">
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-yellow-600 to-yellow-400 rounded-xl blur opacity-25 group-hover:opacity-40 transition duration-1000"></div>
        <div className="relative flex items-center bg-[#1a1a1a] border border-white/10 rounded-xl p-2 shadow-2xl">
          <Search className="w-6 h-6 text-gray-400 ml-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSearch()}
            placeholder="Pesquisar (ex: Pablo Marçal Mindset)..."
            className="flex-1 bg-transparent border-none outline-none text-white px-4 py-3 text-lg placeholder:text-gray-600"
          />
          <button
            onClick={onSearch}
            disabled={loading}
            className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 px-8 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Buscando..." : "Buscar"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 justify-center">
        <div className="flex items-center gap-2 bg-[#1a1a1a] border border-white/10 px-4 py-2 rounded-lg">
          <TrendingUp className="w-4 h-4 text-yellow-500" />
          <select
            value={filters.order}
            onChange={(e) => setFilters({ ...filters, order: e.target.value })}
            className="bg-transparent text-sm text-gray-300 outline-none cursor-pointer"
          >
            <option value="viewCount">Mais Visualizados</option>
            <option value="relevance">Mais Relevantes</option>
            <option value="date">Mais Recentes</option>
            <option value="rating">Melhor Avaliados</option>
          </select>
        </div>

        <div className="flex items-center gap-2 bg-[#1a1a1a] border border-white/10 px-4 py-2 rounded-lg">
          <Clock className="w-4 h-4 text-yellow-500" />
          <select
            value={filters.duration}
            onChange={(e) => setFilters({ ...filters, duration: e.target.value })}
            className="bg-transparent text-sm text-gray-300 outline-none cursor-pointer"
          >
            <option value="medium">Média (4-20 min)</option>
            <option value="long">Longa (&gt;20 min)</option>
            <option value="short">Curta (&lt;4 min)</option>
            <option value="any">Qualquer Duração</option>
          </select>
        </div>
      </div>
    </div>
  );
}
