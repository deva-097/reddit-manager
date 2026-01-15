import json
import os
from flask import Flask, render_template, jsonify, request
import praw
from dotenv import load_dotenv
from functools import lru_cache
import time
import re

# Load environment variables
load_dotenv()

app = Flask(__name__, static_folder='static')

# File to store saved post IDs
SAVED_POSTS_FILE = 'saved_posts.json'

def load_saved_posts():
    """Load saved post IDs from JSON file"""
    if os.path.exists(SAVED_POSTS_FILE):
        try:
            with open(SAVED_POSTS_FILE, 'r') as f:
                return set(json.load(f))
        except:
            return set()
    return set()

def save_saved_posts(saved_posts):
    """Save saved post IDs to JSON file"""
    with open(SAVED_POSTS_FILE, 'w') as f:
        json.dump(list(saved_posts), f)

# Initialize Reddit client
reddit = praw.Reddit(
    client_id=os.getenv('REDDIT_CLIENT_ID'),
    client_secret=os.getenv('REDDIT_CLIENT_SECRET'),
    user_agent=os.getenv('REDDIT_USER_AGENT'),
    username=os.getenv('REDDIT_USERNAME'),
    password=os.getenv('REDDIT_PASSWORD')
)

# Cache for 5 minutes
@lru_cache(maxsize=32)
def get_cached_submission(post_id):
    return reddit.submission(id=post_id)

def format_comment_text(text):
    # Convert markdown links to HTML
    text = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', r'<a href="\2" target="_blank">\1</a>', text)
    # Convert newlines to <br>
    text = text.replace('\n', '<br>')
    return text

def get_comments_html(comments, level=0):
    html = ''
    for comment in comments:
        if isinstance(comment, praw.models.MoreComments):
            continue
        html += f'''
            <div class="comment" style="margin-left: {level * 20}px">
                <div class="comment-header">
                    <span class="comment-author">{comment.author}</span>
                    <span class="comment-score">{comment.score} points</span>
                    <button class="comment-collapse">[-]</button>
                </div>
                <div class="comment-body">
                    <div class="comment-text">{format_comment_text(comment.body)}</div>
                    {get_comments_html(comment.replies, level + 1)}
                </div>
            </div>
        '''
    return html

def get_post_content(submission):
    content = ''

    if submission.is_self:
        content = f'<div class="post-text">{format_comment_text(submission.selftext)}</div>'
    else:
        if submission.url.endswith(('.jpg', '.jpeg', '.png', '.gif')):
            content = f'<div class="post-image"><img src="{submission.url}" alt="Post image"></div>'
        elif 'imgur.com' in submission.url:
            content = f'<div class="post-image"><img src="{submission.url}" alt="Post image"></div>'
        elif 'reddit.com/gallery' in submission.url:
            # Handle Reddit galleries
            gallery_items = []
            for item in submission.gallery_data['items']:
                media_id = item['media_id']
                gallery_items.append(f'<img src="https://i.redd.it/{media_id}.jpg" alt="Gallery image">')
            content = f'<div class="post-gallery">{"".join(gallery_items)}</div>'
        else:
            content = f'<div class="post-link"><a href="{submission.url}" target="_blank">View External Content</a></div>'

    return content

@app.route('/')
def index():
    saved_posts = []
    subreddit_counts = {}
    saved_post_ids = load_saved_posts()
    
    try:
        for item in reddit.user.me().saved(limit=150):
            if isinstance(item, praw.models.Submission):
                saved_posts.append({
                    'id': item.id,
                    'title': item.title,
                    'subreddit': item.subreddit.display_name,
                    'score': item.score,
                    'created_utc': item.created_utc,
                    'permalink': f'https://reddit.com{item.permalink}',
                    'is_saved': item.id in saved_post_ids
                })
                # Count posts per subreddit
                subreddit = item.subreddit.display_name
                subreddit_counts[subreddit] = subreddit_counts.get(subreddit, 0) + 1

        return render_template('index.html', posts=saved_posts, time=time, subreddit_counts=subreddit_counts)
    except Exception as e:
        return render_template('index.html', error=str(e), posts=[], time=time, subreddit_counts={})

@app.route('/post/<post_id>')
def get_post(post_id):
    try:
        submission = get_cached_submission(post_id)
        submission.comments.replace_more(limit=0)  # Remove MoreComments objects
        
        content_html = f'''
            <div class="post-content">
                <h2>{submission.title}</h2>
                <div class="post-meta">
                    <span class="subreddit">r/{submission.subreddit.display_name}</span>
                    <span class="author">Posted by u/{submission.author}</span>
                    <span class="score">{submission.score} points</span>
                    <span class="time">{time.strftime('%Y-%m-%d %H:%M', time.localtime(submission.created_utc))}</span>
                </div>
                <div class="post-body">
                    {get_post_content(submission)}
                </div>
                <div class="comments-section">
                    <h3>Comments</h3>
                    {get_comments_html(submission.comments)}
                </div>
            </div>
        '''
        return jsonify({'html': content_html})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/unsave/<post_id>', methods=['POST'])
def unsave_post(post_id):
    try:
        submission = get_cached_submission(post_id)
        submission.unsave()
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/followed_subreddits')
def get_followed_subreddits():
    try:
        subreddits = []
        for subreddit in reddit.user.subreddits(limit=None):
            subreddits.append({
                'name': subreddit.display_name,
                'subscribers': subreddit.subscribers,
                'icon_img': subreddit.icon_img if hasattr(subreddit, 'icon_img') else None
            })
        return jsonify(subreddits)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/top_posts/<subreddit>')
def get_top_posts(subreddit):
    try:
        # Get filter parameters from query string with defaults
        time_filter = request.args.get('time', 'week')
        limit = request.args.get('limit', 10, type=int)

        # Validate time_filter
        valid_time_filters = ['hour', 'day', 'week', 'month', 'year', 'all']
        if time_filter not in valid_time_filters:
            time_filter = 'week'

        # Clamp limit to reasonable range
        limit = max(5, min(limit, 50))

        posts = []
        for submission in reddit.subreddit(subreddit).top(time_filter=time_filter, limit=limit):
            posts.append({
                'id': submission.id,
                'title': submission.title,
                'score': submission.score,
                'created_utc': submission.created_utc,
                'permalink': submission.permalink,
                'url': submission.url,
                'num_comments': submission.num_comments
            })
        return jsonify(posts)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/mark-saved/<post_id>', methods=['POST'])
def mark_saved(post_id):
    """Mark a post as saved"""
    try:
        saved_posts = load_saved_posts()
        saved_posts.add(post_id)
        save_saved_posts(saved_posts)
        return jsonify({'success': True, 'saved': True})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/unmark-saved/<post_id>', methods=['POST'])
def unmark_saved(post_id):
    """Unmark a post as saved"""
    try:
        saved_posts = load_saved_posts()
        saved_posts.discard(post_id)
        save_saved_posts(saved_posts)
        return jsonify({'success': True, 'saved': False})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/saved-status/<post_id>')
def get_saved_status(post_id):
    """Get the saved status of a post"""
    try:
        saved_posts = load_saved_posts()
        return jsonify({'saved': post_id in saved_posts})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/saved-posts')
def get_saved_posts():
    """Get all saved post IDs"""
    try:
        saved_posts = load_saved_posts()
        return jsonify({'saved_posts': list(saved_posts)})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True) 