import type { VercelRequest, VercelResponse } from '@vercel/node';
import axios from 'axios';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ 
      error: "Configuration Error", 
      details: "YOUTUBE_API_KEY missing in Vercel environment variables." 
    });
  }

  const { q, order = "viewCount", maxResults = "12", videoDuration = "medium" } = req.query;

  try {
    // 1. Search for videos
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

    const items = searchResponse.data.items;
    if (!items || items.length === 0) {
      return res.json({ items: [] });
    }

    // 2. Get detailed statistics
    const videoIds = items.map((item: any) => item.id.videoId).join(",");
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
    console.error("Vercel Function Error:", error.message);
    const status = error.response?.status || 500;
    const message = error.response?.data?.error?.message || error.message;
    res.status(status).json({ error: "YouTube API Error", details: message });
  }
}
