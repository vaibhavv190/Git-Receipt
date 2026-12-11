
const GITHUB_API = "https://api.github.com";

export async function fetchGitHubUser(username) {


    console.log("GitHub token loaded:", Boolean(process.env.GITHUB_TOKEN));
  const response = await fetch(
    `${GITHUB_API}/users/${encodeURIComponent(username)}`,
    {
      headers: {
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json"
      }
    }
  );

  if (response.status === 404) {
    throw new Error("GitHub user not found.");
  }

  if (!response.ok) {
    throw new Error("Unable to fetch GitHub profile.");
  }

  return await response.json();
}

export async function fetchContributionCalendar(
  username,
  year = new Date().getFullYear()
) {
  const query = `
    query($username: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $username) {
        contributionsCollection(from: $from, to: $to) {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }
  `;

  const variables = {
    username,
    from: `${year}-01-01T00:00:00Z`,
    to: `${year}-12-31T23:59:59Z`
  };

  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      query,
      variables
    })
  });

  const result = await response.json();

  if (!response.ok || result.errors) {
    throw new Error(
      result.errors?.[0]?.message || "Unable to fetch contribution calendar."
    );
  }

  const user = result.data?.user;

  if (!user) {
    throw new Error("GitHub user not found.");
  }

  const calendar = user.contributionsCollection.contributionCalendar;

  const contributionDays = calendar.weeks.flatMap(
    week => week.contributionDays
  );

  return {
    totalContributions: calendar.totalContributions,
    contributionDays
  };
}

export async function fetchUserRepositories(username) {
  let allRepositories = [];
  let page = 1;

  while (true) {
    const response = await fetch(
      `${GITHUB_API}/users/${encodeURIComponent(username)}/repos?per_page=100&page=${page}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
          Accept: "application/vnd.github+json"
        }
      }
    );

    if (!response.ok) {
      throw new Error("Unable to fetch repositories.");
    }

    const repositories = await response.json();

    allRepositories = allRepositories.concat(repositories);

    if (repositories.length < 100) {
      break;
    }

    page++;
  }

  return allRepositories;
}


export async function fetchPullRequestStats(username, year = new Date().getFullYear()) {
  const dateRange = `${year}-01-01..${year}-12-31`;

  async function searchPullRequests(query) {
    const url = new URL(`${GITHUB_API}/search/issues`);

    url.searchParams.set("q", query);
    url.searchParams.set("per_page", "1");

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json"
      }
    });

    if (!response.ok) {
      throw new Error("Unable to fetch pull request statistics.");
    }

    return await response.json();
  }

  const openedData = await searchPullRequests(
    `author:${username} type:pr created:${dateRange}`
  );

  const mergedData = await searchPullRequests(
    `author:${username} type:pr is:merged created:${dateRange}`
  );

  return {
    pullRequestsOpened: openedData.total_count,
    pullRequestsMerged: mergedData.total_count
  };
}

export async function fetchCommitActivity(username, year = new Date().getFullYear()) {
  const dateRange = `${year}-01-01..${year}-12-31`;

  const allCommits = [];
  let page = 1;
  let totalCount = 0;
  let incompleteResults = false;

  while (page <= 3) {
    const url = new URL(`${GITHUB_API}/search/commits`);

    url.searchParams.set("q", `author:${username} author-date:${dateRange}`);
    url.searchParams.set("per_page", "100");
    url.searchParams.set("page", page);

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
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

    if (data.items.length < 100) break;

    page++;
  }

  return {
    totalCount,
    commits: allCommits,
    sampleSize: allCommits.length,
    sampleIsComplete: allCommits.length >= totalCount,
    incompleteResults
  };
}
