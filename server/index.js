
import express from "express";
import dotenv from "dotenv";

import {
  fetchGitHubUser,
  fetchUserRepositories,
  fetchPullRequestStats,
  fetchCommitActivity,
  fetchContributionCalendar
} from "./github.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Receipt cache (1-hour expiration)
const receiptCache = new Map();

const CACHE_TTL = 60 * 60 * 1000;

// Middleware
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Git Receipt backend is running!"
  });
});

// Test GitHub profile connection
app.get("/api/test-github/:username", async (req, res) => {
  try {
    const user = await fetchGitHubUser(req.params.username);

    res.json({
      login: user.login,
      name: user.name,
      avatar_url: user.avatar_url,
      html_url: user.html_url
    });
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Test Pull Request statistics
app.get("/api/test-pull-requests/:username", async (req, res) => {
  try {
    const stats = await fetchPullRequestStats(req.params.username);
    res.json(stats);
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Test contribution calendar
app.get("/api/test-contributions/:username", async (req, res) => {
  try {
    const { username } = req.params;
    const year = req.query.year
    ? Number(req.query.year)
    : new Date().getFullYear();

    if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
    return res.status(400).json({
        error: "Invalid GitHub username."
    });
    }

    if (!Number.isInteger(year) || year < 2008 || year > new Date().getFullYear()) {
    return res.status(400).json({
        error: "Invalid year."
    });
    }

    const contributions = await fetchContributionCalendar(
      username,
      year
    );

    res.json(contributions);
  } catch (error) {
    console.error("Contribution API error:", error.message);

    res.status(500).json({
      error: error.message
    });
  }
});

// Test commit activity
app.get("/api/test-commits/:username", async (req, res) => {
  try {
    const data = await fetchCommitActivity(req.params.username);

    res.json({
      totalCount: data.totalCount,
      sampleSize: data.sampleSize,
      sampleIsComplete: data.sampleIsComplete,
      incompleteResults: data.incompleteResults,
      commits: data.commits.map(commit => ({
        message: commit.commit.message,
        date: commit.commit.author.date,
        author: commit.author?.login
      }))
    });
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Main GitHub receipt data endpoint

app.get("/api/receipt/:username", async (req, res) => {
  try {
    const { username } = req.params;
    const year = Number(req.query.year) || new Date().getFullYear();

    // Create a unique cache key for username and year
    const cacheKey = `${username.toLowerCase()}-${year}`;

    // Check whether valid cached data exists
    const cachedData = receiptCache.get(cacheKey);

    if (cachedData && Date.now() < cachedData.expiresAt) {
      console.log("Serving receipt from cache:", cacheKey);
      return res.json(cachedData.data);
    }

    // Remove expired cache entry
    if (cachedData) {
      receiptCache.delete(cacheKey);
    }

    // Fetch all GitHub data simultaneously
    const [
      user,
      repositories,
      pullRequests,
      commits,
      contributions
    ] = await Promise.all([
      fetchGitHubUser(username),
      fetchUserRepositories(username),
      fetchPullRequestStats(username, year),
      fetchCommitActivity(username, year),
      fetchContributionCalendar(username, year)
    ]);

    // Prepare complete receipt data
    const receiptData = {
      user: {
        username: user.login,
        name: user.name,
        avatar: user.avatar_url,
        profileUrl: user.html_url
      },
      year,
      repositories,
      pullRequests,
      commits,
      contributions
    };

    // Store the data in cache
    receiptCache.set(cacheKey, {
      data: receiptData,
      expiresAt: Date.now() + CACHE_TTL
    });

    console.log("Fresh GitHub data cached:", cacheKey);

    res.json(receiptData);

  } catch (error) {
    console.error("Receipt API error:", error.message);

    res.status(500).json({
      error: error.message
    });
  }
});


// Start server
app.listen(PORT, () => {
  console.log(`Git Receipt backend running on port ${PORT}`);
});
