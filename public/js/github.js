
export async function fetchGitHubUser(username) {
  const response = await fetch(
    `https://api.github.com/users/${username}`
  );

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("GitHub user not found.");
    }

    throw new Error("Something went wrong while fetching GitHub data.");
  }

  const userData = await response.json();

  return userData;
}



export async function fetchUserRepositories(username) {

  let allRepositories = [];
  let page = 1;

  while (true) {

    const response = await fetch(
      `https://api.github.com/users/${username}/repos?per_page=100&page=${page}&sort=updated`
    );

    if (!response.ok) {
      throw new Error("Unable to fetch repositories.");
    }

    const repositories = await response.json();

    allRepositories = allRepositories.concat(repositories);

    // If fewer than 100 repositories are returned,
    // there are no more pages.
    if (repositories.length < 100) {
      break;
    }

    page++;
  }

  return allRepositories;
}


export async function fetchPullRequestStats(username, year = new Date().getFullYear()) {

  const dateRange = `${year}-01-01..${year}-12-31`;

  // Fetch PRs created by the user during the year
  const openedQuery = `author:${username} type:pr created:${dateRange}`;

  const openedURL = new URL("https://api.github.com/search/issues");
  openedURL.searchParams.set("q", openedQuery);

  const openedResponse = await fetch(openedURL);

  if (!openedResponse.ok) {
    throw new Error("Unable to fetch opened pull requests.");
  }

  const openedData = await openedResponse.json();


  // Fetch merged PRs created by the user during the year
  const mergedQuery = `author:${username} type:pr is:merged created:${dateRange}`;

  const mergedURL = new URL("https://api.github.com/search/issues");
  mergedURL.searchParams.set("q", mergedQuery);

  const mergedResponse = await fetch(mergedURL);

  if (!mergedResponse.ok) {
    throw new Error("Unable to fetch merged pull requests.");
  }

  const mergedData = await mergedResponse.json();


  return {
    pullRequestsOpened: openedData.total_count,
    pullRequestsMerged: mergedData.total_count,
    incompleteResults:
      openedData.incomplete_results || mergedData.incomplete_results
  };

}

export async function fetchCommitActivity(username, year = new Date().getFullYear()) {

  const query = `author:${username} author-date:${year}-01-01..${year}-12-31`;

  const allCommits = [];

  let totalCount = 0;
  let incompleteResults = false;

  // Fetch a maximum of 3 pages (300 commits)
  for (let page = 1; page <= 3; page++) {

    const url = new URL("https://api.github.com/search/commits");

    url.searchParams.set("q", query);
    url.searchParams.set("per_page", "100");
    url.searchParams.set("page", String(page));

    const response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json"
      }
    });

    if (!response.ok) {
      throw new Error("Unable to fetch commit activity.");
    }

    const data = await response.json();

    totalCount = data.total_count;
    incompleteResults = data.incomplete_results;

    allCommits.push(...data.items);

    if (data.items.length < 100) {
      break;
    }
  }

  const sampleIsComplete =
    !incompleteResults && totalCount <= allCommits.length;

  return {
    totalCount,
    commits: allCommits,
    sampleSize: allCommits.length,
    sampleIsComplete,
    incompleteResults
  };

}
