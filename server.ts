import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import axios from "axios";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/debug", (req, res) => {
    const apiKey = process.env.YOUTUBE_API_KEY;
    const envVars = Object.keys(process.env).filter(k => k.includes("API") || k.includes("KEY"));
    
    res.json({
      status: "ok",
      apiKeyConfigured: !!apiKey,
      apiKeyPrefix: apiKey ? apiKey.substring(0, 4) + "..." : null,
      envVarsFound: envVars,
      nodeEnv: process.env.NODE_ENV
    });
  });

  app.get("/api/youtube/search", async (req, res) => {
    try {
      const apiKey = process.env.YOUTUBE_API_KEY;
      
      // Debug logging
      console.log("--- Search Request ---");
      console.log("API Key configured:", !!apiKey);
      if (apiKey) console.log("API Key prefix:", apiKey.substring(0, 4) + "...");
      
      if (!apiKey) {
        console.error("Error: YOUTUBE_API_KEY is missing.");
        return res.status(500).json({ 
          error: "Configuration Error", 
          details: "A chave da API do YouTube não foi encontrada. Verifique se YOUTUBE_API_KEY está configurada no .env ou Secrets." 
        });
      }

      const { q, order = "viewCount", maxResults = "12", videoDuration = "medium" } = req.query;
      console.log("Query params:", { q, order, maxResults, videoDuration });

      // 1. Search for videos
      console.log("Calling YouTube Search API...");
      const searchResponse = await axios.get("https://www.googleapis.com/youtube/v3/search", {
        params: {
          part: "snippet",
          maxResults,
          q,
          type: "video",
          order,
          videoDuration, 
          key: apiKey,
        },
      });

      console.log("Search API Status:", searchResponse.status);
      const items = searchResponse.data.items;
      console.log("Items found:", items?.length || 0);

      if (!items || items.length === 0) {
        return res.json({ items: [] });
      }

      // 2. Get detailed statistics
      const videoIds = items.map((item: any) => item.id.videoId).join(",");
      console.log("Fetching details for IDs:", videoIds);
      
      const statsResponse = await axios.get("https://www.googleapis.com/youtube/v3/videos", {
        params: {
          part: "statistics,contentDetails",
          id: videoIds,
          key: apiKey,
        },
      });

      // 3. Merge stats
      const statsMap = new Map(
        statsResponse.data.items.map((item: any) => [item.id, item])
      );

      const detailedItems = items.map((item: any) => {
        const details = statsMap.get(item.id.videoId);
        return {
          ...item,
          statistics: details ? (details as any).statistics : {},
          contentDetails: details ? (details as any).contentDetails : {},
        };
      });

      res.json({ items: detailedItems });
    } catch (error: any) {
      console.error("YouTube API Error Details:");
      if (error.response) {
        console.error("Status:", error.response.status);
        console.error("Data:", JSON.stringify(error.response.data, null, 2));
        
        // Return the specific YouTube API error message to the client
        const ytError = error.response.data?.error?.message || JSON.stringify(error.response.data);
        return res.status(error.response.status).json({ 
          error: "YouTube API Error", 
          details: `Erro do YouTube: ${ytError}` 
        });
      } else {
        console.error("Error Message:", error.message);
        return res.status(500).json({ 
          error: "Internal Server Error", 
          details: error.message 
        });
      }
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
