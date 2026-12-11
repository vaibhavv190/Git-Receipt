import html2canvas from "html2canvas";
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

    
    const response = await fetch(
      `/api/receipt/${encodeURIComponent(username)}`
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Unable to fetch GitHub data.");
    }

    const backendData = await response.json();

    // Fetch actual GitHub contribution calendar
    const contributionStats = calculateContributionStats(
        backendData.contributions.contributionDays,
        backendData.year
    );

    const userData = backendData.user;
    const repositories = backendData.repositories;
    const pullRequestStats = backendData.pullRequests;
    const commitData = backendData.commits;

    const repositoryStats = calculateRepositoryStats(
      repositories,
      backendData.year
    );

    const commitEstimates = calculateCommitEstimates(commitData);


    const receiptData = {
    user: {
    username: userData.username,
    name: userData.name,
    avatar: userData.avatar,
    profileUrl: userData.profileUrl
    },

    year: backendData.year,
    contributions: contributionStats,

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
console.log("Contribution Statistics:", receiptData.contributions);

const finalReceipt = generateReceipt(receiptData);

console.log("Generated Receipt:", finalReceipt);
renderReceipt(finalReceipt);

    console.log("Commit Estimates:", commitEstimates);

    console.log("Commit Activity:", commitData);

    console.log("Pull Request Statistics:", pullRequestStats);

    console.log("Repository Statistics:", repositoryStats);

    



    statusElement.textContent = `Successfully fetched ${userData.username}'s profile!`;

  } catch (error) {
    statusElement.textContent = error.message;
    console.error(error);
  }
});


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
