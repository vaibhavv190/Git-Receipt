import html2canvas from "html2canvas";
import {
  fetchGitHubUser,
  fetchUserRepositories,
  fetchPullRequestStats,
  fetchCommitActivity
} from "./github.js";

import { generateReceipt } from "./receipt.js";



import {
  calculateRepositoryStats,
  calculateContributionStats,
  calculateCommitEstimates
} from "./stats.js";

console.log("Git Receipt application loaded");

const usernameForm = document.getElementById("username-form");
const usernameInput = document.getElementById("username-input");
const statusElement = document.getElementById("status");

const downloadButton = document.getElementById("download-button");

usernameForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = usernameInput.value.trim();

  if (!username) return;

  try {
    statusElement.textContent = "Fetching GitHub data...";

    const userData = await fetchGitHubUser(username);
    const repositories = await fetchUserRepositories(username);

    const repositoryStats = calculateRepositoryStats(repositories);

    const pullRequestStats = await fetchPullRequestStats(username);

    const commitData = await fetchCommitActivity(username);

    const commitEstimates = calculateCommitEstimates(commitData);

    const currentYear = new Date().getFullYear();

    const receiptData = {
    user: {
        username: userData.login,
        name: userData.name,
        avatar: userData.avatar_url,
        profileUrl: userData.html_url
    },

    year: currentYear,

    repositories: repositoryStats,

    pullRequests: pullRequestStats,

    commits: {
        total: commitData.totalCount,
        sampleSize: commitData.sampleSize,
        sampleIsComplete: commitData.sampleIsComplete,
        incompleteResults: commitData.incompleteResults,
        estimates: commitEstimates
    }
    };

console.log("Complete Receipt Data:", receiptData);

const finalReceipt = generateReceipt(receiptData);

console.log("Generated Receipt:", finalReceipt);
renderReceipt(finalReceipt);

    console.log("Commit Estimates:", commitEstimates);

    console.log("Commit Activity:", commitData);

    console.log("Pull Request Statistics:", pullRequestStats);

    console.log("Repository Statistics:", repositoryStats);

    console.log("GitHub User Data:", userData);
    console.log("User Repositories:", repositories);



    statusElement.textContent = `Successfully fetched ${userData.login}'s profile!`;

  } catch (error) {
    statusElement.textContent = error.message;
    console.error(error);
  }
});




const sampleContributionDays = [
  { date: "2026-01-01", contributionCount: 2 },
  { date: "2026-01-02", contributionCount: 5 },
  { date: "2026-01-03", contributionCount: 0 },
  { date: "2026-01-04", contributionCount: 3 },
  { date: "2026-01-05", contributionCount: 1 },
  { date: "2026-01-06", contributionCount: 4 },
  { date: "2026-01-07", contributionCount: 0 }
];

console.log(
  "Contribution Statistics:",
  calculateContributionStats(sampleContributionDays, 2026)
);


function renderReceipt(data) {
  const receiptSection = document.getElementById("receipt-data");
  const receiptContent = document.getElementById("receipt-content");

  receiptContent.innerHTML = "";

  const details = [
    `Git Receipt — ${data.year}`,
    `Username: ${data.user.username}`,
    `Total Repositories: ${data.repositories.totalRepos}`,
    `Repositories Created This Year: ${data.repositories.reposCreatedThisYear}`,
    `Total Stars: ${data.repositories.totalStars}`,
    `Top Language: ${data.repositories.topLanguage || "N/A"}`,
    `Pull Requests Opened: ${data.pullRequests.pullRequestsOpened}`,
    `Pull Requests Merged: ${data.pullRequests.pullRequestsMerged}`,
    `Commits Reported: ${data.commits.total}`,
    `Estimated Weekend Commits: ${data.commits.estimates.estimatedWeekendCommits}`,
    `Estimated Late-Night Commits: ${data.commits.estimates.estimatedLateNightCommits}`,
    `Receipt ID: ${data.receipt.id}`,
    `Subtotal: ${data.receipt.subtotal}`,
    `Tax: ${data.receipt.tax}`,
    `Total: ${data.receipt.total}`
  ];

  details.forEach((detail) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = detail;
    receiptContent.appendChild(paragraph);
  });

  receiptSection.hidden = false;
}


downloadButton.addEventListener("click", async () => {
  const receiptContent = document.getElementById("receipt-content");

  try {
    statusElement.textContent = "Preparing your receipt...";

    const canvas = await html2canvas(receiptContent);

    const image = canvas.toDataURL("image/png");

    const link = document.createElement("a");

    link.href = image;
    link.download = "git-receipt.png";

    link.click();

    statusElement.textContent = "Receipt downloaded successfully!";
  } catch (error) {
    console.error("Download error:", error);
    statusElement.textContent = "Unable to download receipt.";
  }
});
