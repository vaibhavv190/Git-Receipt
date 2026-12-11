import { fetchGitHubUser } from "./github.js";
import express from "express";
import dotenv from "dotenv";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Test route
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Git Receipt backend is running!"
  });
});

// Test GitHub API connection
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

// Start server
app.listen(PORT, () => {
  console.log(`Git Receipt backend running on port ${PORT}`);
});
