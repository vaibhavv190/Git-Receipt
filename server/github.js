
const GITHUB_API = "https://api.github.com";

export async function fetchGitHubUser(username) {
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