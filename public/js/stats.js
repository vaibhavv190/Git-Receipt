
export function calculateStats(data) {
  // General statistics can be added here later.
  return {};
}



// REPOSITORY STATISTICS


export function calculateRepositoryStats(
  repositories,
  year = new Date().getFullYear()
) {
  // Total public repositories
  const totalRepos = repositories.length;

  // Repositories created during the requested year
  const reposCreatedThisYear = repositories.filter((repo) => {
    return new Date(repo.created_at).getFullYear() === year;
  }).length;

  // Total stars across all repositories
  const totalStars = repositories.reduce((total, repo) => {
    return total + (repo.stargazers_count || 0);
  }, 0);

  // Count repositories by programming language
  const languageCount = {};

  repositories.forEach((repo) => {
    if (repo.language) {
      languageCount[repo.language] =
        (languageCount[repo.language] || 0) + 1;
    }
  });

  // Find the most commonly used language
  let topLanguage = "N/A";
  let highestCount = 0;

  for (const language in languageCount) {
    if (languageCount[language] > highestCount) {
      highestCount = languageCount[language];
      topLanguage = language;
    }
  }

  return {
    totalRepos,
    reposCreatedThisYear,
    totalStars,
    topLanguage,
    languageCount
  };
}


// CONTRIBUTION STATISTICS


export function calculateContributionStats(
  contributionDays,
  year = new Date().getFullYear()
) {
  // Get today's date in local time
  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  // Keep only the requested year's contribution days
  const yearDays = contributionDays
    .filter((day) => day.date.startsWith(String(year)))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Calculate total contributions
  const totalContributions = yearDays.reduce(
    (total, day) => total + (day.contributionCount || 0),
    0
  );

  // Calculate longest contribution streak
  let longestStreak = 0;
  let streak = 0;
  let previousDate = null;

  for (const day of yearDays) {
    const currentDate = new Date(`${day.date}T00:00:00Z`);

    if (day.contributionCount > 0) {
      if (previousDate !== null) {
        const difference =
          (currentDate.getTime() - previousDate.getTime()) /
          (1000 * 60 * 60 * 24);

        streak = difference === 1 ? streak + 1 : 1;
      } else {
        streak = 1;
      }

      longestStreak = Math.max(longestStreak, streak);
      previousDate = currentDate;

    } else {
      streak = 0;
      previousDate = null;
    }
  }

  // Calculate current contribution streak
  let currentStreak = 0;

  // Current streak applies only to the current calendar year
  if (Number(year) === today.getFullYear()) {
    const eligibleDays = yearDays.filter(
      (day) => day.date <= todayString
    );

    if (eligibleDays.length > 0) {
      let index = eligibleDays.length - 1;

      // If today has no contributions, yesterday can anchor the streak
      if (
        eligibleDays[index].date === todayString &&
        eligibleDays[index].contributionCount === 0
      ) {
        index--;
      }

      if (index >= 0) {
        const anchorDate = eligibleDays[index].date;

        // A current streak must end today or yesterday
        const yesterday = new Date(`${todayString}T00:00:00Z`);
        yesterday.setUTCDate(yesterday.getUTCDate() - 1);

        const yesterdayString = yesterday.toISOString().slice(0, 10);

        if (
          anchorDate === todayString ||
          anchorDate === yesterdayString
        ) {
          let expectedDate = new Date(`${anchorDate}T00:00:00Z`);

          while (index >= 0) {
            const day = eligibleDays[index];
            const dayDate = new Date(`${day.date}T00:00:00Z`);

            // Stop if there is no contribution or a missing date
            if (
              day.contributionCount <= 0 ||
              dayDate.getTime() !== expectedDate.getTime()
            ) {
              break;
            }

            currentStreak++;

            expectedDate.setUTCDate(
              expectedDate.getUTCDate() - 1
            );

            index--;
          }
        }
      }
    }
  }

  return {
    totalContributions,
    longestStreak,
    currentStreak
  };
}


// COMMIT ESTIMATES


export function calculateCommitEstimates(commitData) {
  const commits = commitData.commits || [];
  const totalCount = commitData.totalCount || 0;

  let weekendSampleCount = 0;
  let lateNightSampleCount = 0;
  let validSampleSize = 0;

  // Analyse the available commit sample
  commits.forEach((item) => {
    const timestamp = item.commit?.author?.date;

    if (!timestamp) return;

    const date = new Date(timestamp);

    // Ignore invalid timestamps
    if (Number.isNaN(date.getTime())) return;

    validSampleSize++;

    // Use the visitor's local timezone
    const day = date.getDay();
    const hour = date.getHours();

    // Saturday = 6, Sunday = 0
    if (day === 0 || day === 6) {
      weekendSampleCount++;
    }

    // Late night = 10 PM to before 5 AM
    if (hour >= 22 || hour < 5) {
      lateNightSampleCount++;
    }
  });

  // Avoid division by zero
  if (validSampleSize === 0) {
    return {
      estimatedWeekendCommits: 0,
      estimatedLateNightCommits: 0,
      weekendSampleCount: 0,
      lateNightSampleCount: 0,
      sampleSize: 0,
      isEstimate: true,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    };
  }

  // Calculate proportions from the valid sample
  const weekendPercentage =
    weekendSampleCount / validSampleSize;

  const lateNightPercentage =
    lateNightSampleCount / validSampleSize;

  // Estimate totals using the sample proportions
  const estimatedWeekendCommits = Math.round(
    weekendPercentage * totalCount
  );

  const estimatedLateNightCommits = Math.round(
    lateNightPercentage * totalCount
  );

  return {
    estimatedWeekendCommits,
    estimatedLateNightCommits,
    weekendSampleCount,
    lateNightSampleCount,
    sampleSize: validSampleSize,
    isEstimate: true,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  };
}
