export function calculateStats(data) {
    // GitHub statistics calculations will be implemented in Phase 2.
}

export function calculateRepositoryStats(
  repositories,
  year = new Date().getFullYear()
) {

  // 1. Total public repositories
    const totalRepos = repositories.length;
  // 2. Repositories created this year
    const reposCreatedThisYear = repositories.filter((repo) => {
    return new Date(repo.created_at).getFullYear() === year;
    }).length;


  // 2. Total stars across all repositories
  const totalStars = repositories.reduce((total, repo) => {
    return total + repo.stargazers_count;
  }, 0);


  // 3. Count repositories by programming language
  const languageCount = {};

  repositories.forEach((repo) => {

    // Some repositories might not have a language
    if (repo.language) {

      if (languageCount[repo.language]) {
        languageCount[repo.language]++;
      } else {
        languageCount[repo.language] = 1;
      }

    }

  });


  // Find the language with the highest repository count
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
    totalStars,
    topLanguage,
    languageCount,
    reposCreatedThisYear
    };

}


export function calculateContributionStats(contributionDays, year) {

  // Get today's date in local time
  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  // Use the requested year only
  const yearDays = contributionDays
    .filter(day => day.date.startsWith(String(year)))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Calculate total contributions
  const totalContributions = yearDays.reduce(
    (total, day) => total + day.contributionCount,
    0
  );

  // Calculate longest streak
  let currentStreak = 0;
  let longestStreak = 0;
  let previousDate = null;

  for (const day of yearDays) {

    const currentDate = new Date(`${day.date}T00:00:00Z`);

    if (day.contributionCount > 0) {

      if (previousDate !== null) {
        const difference =
          (currentDate - previousDate) / (1000 * 60 * 60 * 24);

        currentStreak = difference === 1 ? currentStreak + 1 : 1;
      } else {
        currentStreak = 1;
      }

      previousDate = currentDate;

      longestStreak = Math.max(longestStreak, currentStreak);

    } else {
      currentStreak = 0;
      previousDate = null;
    }
  }

  // Calculate current streak
  let activeStreak = 0;

  const eligibleDays = yearDays.filter(day => day.date <= todayString);

  if (eligibleDays.length > 0) {

    let index = eligibleDays.length - 1;

    // If today has no contribution, allow yesterday to anchor the streak
    if (
      eligibleDays[index].date === todayString &&
      eligibleDays[index].contributionCount === 0
    ) {
      index--;
    }

    if (index >= 0) {

      let expectedDate = new Date(`${eligibleDays[index].date}T00:00:00Z`);

      while (index >= 0) {

        const day = eligibleDays[index];
        const dayDate = new Date(`${day.date}T00:00:00Z`);

        if (
          day.contributionCount === 0 ||
          dayDate.getTime() !== expectedDate.getTime()
        ) {
          break;
        }

        activeStreak++;

        expectedDate.setUTCDate(expectedDate.getUTCDate() - 1);
        index--;
      }
    }
  }

  return {
    totalContributions,
    longestStreak,
    currentStreak: activeStreak
  };

}



export function calculateCommitEstimates(commitData) {

  const commits = commitData.commits;
  const totalCount = commitData.totalCount;
  const sampleSize = commits.length;

  let weekendSampleCount = 0;
  let lateNightSampleCount = 0;

  // Analyse every commit in our retrieved sample
  commits.forEach((item) => {

    const date = new Date(item.commit.author.date);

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
  if (sampleSize === 0) {
    return {
      estimatedWeekendCommits: 0,
      estimatedLateNightCommits: 0,
      sampleSize: 0,
      isEstimate: true
    };
  }

  // Calculate proportions from our sample
  const weekendPercentage =
    weekendSampleCount / sampleSize;

  const lateNightPercentage =
    lateNightSampleCount / sampleSize;

  // Project those proportions onto the reported total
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
    sampleSize,
    isEstimate: true,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  };

}
