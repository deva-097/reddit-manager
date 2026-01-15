# Reddit Saved Posts Manager

A Flask web app to view, browse, and manage your saved Reddit posts with a clean interface.

## Features

- **View Saved Posts** - Display your last 150 saved Reddit posts
- **Subreddit Filtering** - Filter posts by subreddit with post counts
- **Inline Post Viewer** - View post content and comments without leaving the app
- **Unsave Posts** - Remove posts from your Reddit saved list directly
- **Local Bookmarks** - Mark posts locally for quick reference
- **Keyboard Navigation** - Use j/k to navigate posts, Enter to open, Escape to close
- **Browse Followed Subreddits** - View top posts from your subscribed subreddits
- **Flexible Filters** - Filter top posts by time period (day/week/month/year) and count (10/20)
- **Media Support** - Displays images, galleries, and external links
- **Dark Mode** - Toggle between light and dark themes

## Tech Stack

- **Backend:** Python 3.13, Flask 3.1.2
- **Reddit API:** PRAW 7.8.1
- **Frontend:** Vanilla JavaScript, CSS

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/deva-097/reddit-manager.git
cd reddit-manager
```

### 2. Create a virtual environment

```bash
python3 -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Create a Reddit App

1. Go to [Reddit App Preferences](https://www.reddit.com/prefs/apps)
2. Click **"create another app..."**
3. Fill in:
   - **Name:** Any name (e.g., "saved-posts-viewer")
   - **Type:** Select **"script"**
   - **Redirect URI:** `http://localhost:8080`
4. Click **Create app**
5. Note down:
   - **Client ID:** The string under your app name
   - **Client Secret:** The secret shown

### 4. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```
REDDIT_CLIENT_ID=your_client_id
REDDIT_CLIENT_SECRET=your_client_secret
REDDIT_USERNAME=your_reddit_username
REDDIT_PASSWORD=your_reddit_password
REDDIT_USER_AGENT=reddit-saved-manager:v1.0 (by /u/your_username)
```

### 5. Run the app

```bash
python app.py
```

Open http://localhost:5000 in your browser.

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Main page with saved posts |
| `/post/<post_id>` | GET | Get post content and comments |
| `/unsave/<post_id>` | POST | Unsave a post from Reddit |
| `/api/followed_subreddits` | GET | List subscribed subreddits |
| `/api/top_posts/<subreddit>` | GET | Get top posts from a subreddit |
| `/api/saved-status/<post_id>` | GET | Check local bookmark status |
| `/api/mark-saved/<post_id>` | POST | Add local bookmark |
| `/api/unmark-saved/<post_id>` | POST | Remove local bookmark |

## Security

- Never commit your `.env` file
- The app uses Reddit's OAuth with password grant (script apps only)
- Your credentials are stored locally and never transmitted elsewhere

## Future Enhancements

- **OAuth Sign-in** - Replace password-based auth with "Sign in with Reddit" for easier setup and multi-user support
- **Hosted Version** - Deploy as a public service where users can sign in without running locally

## License

MIT
