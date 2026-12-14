// Wires the printer form to the real /api/receipt endpoint and renders the
// result into the tray. Statistics come entirely from stats.js — this file
// never computes or invents a number of its own.

import html2canvas from "html2canvas";
import { generateReceipt } from "./receipt.js";
import { renderReceiptHTML } from "./render.js";

import {
  calculateRepositoryStats,
  calculateContributionStats,
  calculateCommitEstimates
} from "./stats.js";

const usernameForm = document.getElementById("username-form");
const usernameInput = document.getElementById("username-input");
const statusElement = document.getElementById("status");
const printerStateLabel = document.getElementById("printer-state");
const printButton = usernameForm.querySelector(".btn--print");

const trayEmpty = document.getElementById("tray-empty");
const trayLoading = document.getElementById("tray-loading");
const trayError = document.getElementById("tray-error");
const trayErrorMessage = document.getElementById("tray-error-message");
const receiptNode = document.getElementById("receipt");
const receiptActions = document.getElementById("receipt-actions");
const downloadButton = document.getElementById("download-button");
const reprintButton = document.getElementById("reprint-button");

const USERNAME_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Tray state machine: exactly one panel visible at a time ----------

function showTrayState(name) {
  trayEmpty.hidden = name !== "empty";
  trayLoading.hidden = name !== "loading";
  trayError.hidden = name !== "error";
  receiptNode.hidden = name !== "receipt";
  receiptActions.hidden = name !== "receipt";
}

function setPrinterBusy(isBusy) {
  printButton.disabled = isBusy;
  printButton.setAttribute("aria-busy", String(isBusy));
  if (printerStateLabel) {
    printerStateLabel.textContent = isBusy ? "PRINTING" : "READY";
  }
}

function resetToEmpty() {
  showTrayState("empty");
  statusElement.textContent = "";
  receiptNode.classList.remove("is-feeding", "is-stamping");
  receiptNode.innerHTML = "";
  usernameInput.focus();
}

// ---------- Main flow ----------

usernameForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = usernameInput.value.trim().replace(/^@/, "");
  const year = Number(document.getElementById("year-select").value);

  if (!username) {
    statusElement.textContent = "Enter a GitHub username first.";
    usernameInput.focus();
    return;
  }

  if (!USERNAME_PATTERN.test(username)) {
    statusElement.textContent = "That doesn't look like a valid GitHub username.";
    usernameInput.focus();
    return;
  }

  setPrinterBusy(true);
  showTrayState("loading");
  statusElement.textContent = `Fetching ${username}'s ${year} activity…`;

  try {
    const response = await fetch(
      `/api/receipt/${encodeURIComponent(username)}?year=${encodeURIComponent(year)}`
    );

    if (!response.ok) {
      let message = "Unable to fetch GitHub data.";
      try {
        const errorData = await response.json();
        message = errorData.error || message;
      } catch {
        /* non-JSON error body: keep the default message */
      }
      throw new Error(message);
    }

    const backendData = await response.json();

    const repositoryStats = calculateRepositoryStats(
      backendData.repositories,
      backendData.year
    );

    const contributionStats = calculateContributionStats(
      backendData.contributions.contributionDays,
      backendData.year
    );

    const commitEstimates = calculateCommitEstimates(backendData.commits);

    const receiptData = generateReceipt({
      user: backendData.user,
      year: backendData.year,
      repositories: repositoryStats,
      pullRequests: backendData.pullRequests,
      commits: {
        total: backendData.commits.totalCount,
        sampleSize: backendData.commits.sampleSize,
        sampleIsComplete: backendData.commits.sampleIsComplete,
        incompleteResults: backendData.commits.incompleteResults,
        estimates: commitEstimates
      },
      contributions: contributionStats
    });

    renderReceipt(receiptData);

    statusElement.textContent = `Printed @${receiptData.user.username}'s ${receiptData.year} receipt.`;
  } catch (error) {
    console.error(error);
    trayErrorMessage.textContent = error.message || "Something jammed. Try again.";
    showTrayState("error");
    statusElement.textContent = error.message || "Something jammed. Try again.";
  } finally {
    setPrinterBusy(false);
  }
});

function renderReceipt(data) {
  receiptNode.innerHTML = renderReceiptHTML(data);
  showTrayState("receipt");

  if (prefersReducedMotion()) {
    receiptNode.classList.remove("is-feeding", "is-stamping");
    return;
  }

  // Restart the reveal/stamp animations even on a second receipt.
  receiptNode.classList.remove("is-feeding", "is-stamping");
  // eslint-disable-next-line no-unused-expressions
  receiptNode.offsetHeight; // force reflow so the class re-triggers
  receiptNode.classList.add("is-feeding", "is-stamping");
}

reprintButton.addEventListener("click", resetToEmpty);

// ---------- PNG export: the receipt only, not the page around it ----------

downloadButton.addEventListener("click", async () => {
  downloadButton.disabled = true;
  const previousStatus = statusElement.textContent;
  statusElement.textContent = "Preparing your PNG…";

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const canvas = await html2canvas(receiptNode, {
      backgroundColor: getComputedStyle(receiptNode).backgroundColor,
      scale: 3,
      useCORS: true
    });

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Could not create the image.");

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `git-receipt-${usernameInput.value.trim().replace(/^@/, "") || "receipt"}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    statusElement.textContent = "Receipt downloaded.";
  } catch (error) {
    console.error("Download error:", error);
    statusElement.textContent = "Couldn't export the PNG. Try again.";
  } finally {
    downloadButton.disabled = false;
    if (statusElement.textContent === "Preparing your PNG…") {
      statusElement.textContent = previousStatus;
    }
  }
});
