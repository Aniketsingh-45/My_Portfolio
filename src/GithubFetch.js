export async function initGithubFetch() {
  const GITHUB_USERNAME = 'Aniketsingh-45';
  const API_URL = `https://api.github.com/users/${GITHUB_USERNAME}`;
  
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error('GitHub API fetch failed');
    
    const data = await response.json();
    
    // Update DOM elements
    const avatarEl = document.getElementById('gh-avatar');
    const nameEl = document.getElementById('gh-name');
    const bioEl = document.getElementById('gh-bio');
    const reposEl = document.getElementById('gh-repos');
    const joinedEl = document.getElementById('gh-joined');
    
    if (avatarEl && data.avatar_url) avatarEl.src = data.avatar_url;
    if (nameEl && data.name) nameEl.textContent = data.name;
    if (bioEl && data.bio) bioEl.textContent = data.bio;
    
    // Animate numbers if possible, or just set them
    if (reposEl && data.public_repos !== undefined) reposEl.textContent = data.public_repos;
    
    if (joinedEl && data.created_at) {
      const year = new Date(data.created_at).getFullYear();
      joinedEl.textContent = year;
    }

  } catch (error) {
    console.error('Error fetching GitHub data:', error);
    // Fallbacks
    const bioEl = document.getElementById('gh-bio');
    if (bioEl && bioEl.textContent === 'Loading...') {
      bioEl.textContent = 'Passionate about coding, AI & creative development';
    }
  }
}
