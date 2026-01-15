// Following tab state (global for access by functions)
let followingState = {
    timeFilter: 'week',
    postCount: 10,
    selectedSubreddit: null
};

// Keyboard navigation state (global)
let keyboardState = {
    selectedIndex: -1,
    enabled: false  // Only active on Saved Posts tab
};

document.addEventListener('DOMContentLoaded', function() {
    // Initialize dark mode from localStorage
    const darkMode = localStorage.getItem('darkMode') === 'true';
    if (darkMode) {
        document.body.classList.add('dark-mode');
    }

    // Handle dark mode toggle
    document.getElementById('dark-mode-toggle').addEventListener('click', function() {
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
    });

    // Handle comment collapsing
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('comment-collapse')) {
            const commentBody = e.target.closest('.comment').querySelector('.comment-body');
            commentBody.style.display = commentBody.style.display === 'none' ? 'block' : 'none';
            e.target.textContent = commentBody.style.display === 'none' ? '[+]' : '[-]';
        }
    });

    // Handle post selection (for Saved Posts tab)
    document.addEventListener('click', function(e) {
        const postElement = e.target.closest('.post');
        if (postElement && !e.target.classList.contains('unsave-button')) {
            const contentStandard = document.getElementById('content-standard');
            loadPostContent(postElement.dataset.postId, contentStandard);
        }
    });

    // Handle unsave button clicks
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('unsave-button')) {
            e.stopPropagation();
            const postId = e.target.dataset.postId;
            if (confirm('Are you sure you want to unsave this post?')) {
                unsavePost(postId, e.target.closest('.post'));
            }
        }
    });

    // Handle saved toggle button clicks
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('saved-toggle')) {
            e.stopPropagation();
            const postId = e.target.dataset.postId;
            const isCurrentlySaved = e.target.classList.contains('saved');
            
            if (isCurrentlySaved) {
                // Unmark as saved
                fetch(`/api/unmark-saved/${postId}`, { method: 'POST' })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            e.target.classList.remove('saved');
                            e.target.classList.add('not-saved');
                            e.target.textContent = 'Mark Saved';
                            e.target.closest('.post').dataset.saved = 'false';
                        }
                    })
                    .catch(error => console.error('Error:', error));
            } else {
                // Mark as saved
                fetch(`/api/mark-saved/${postId}`, { method: 'POST' })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            e.target.classList.remove('not-saved');
                            e.target.classList.add('saved');
                            e.target.textContent = '✓ Saved';
                            e.target.closest('.post').dataset.saved = 'true';
                        }
                    })
                    .catch(error => console.error('Error:', error));
            }
        }
    });

    // Handle filter toggle clicks
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('filter-toggle')) {
            const filterType = e.target.dataset.filter;
            
            // Update active filter button
            document.querySelectorAll('.filter-toggle').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            
            // Apply filter
            filterPosts(filterType);
        }
    });

    // Handle dropdown filter functionality
    const filterDropdownToggle = document.getElementById('filter-dropdown-toggle');
    const filterDropdownMenu = document.getElementById('filter-dropdown-menu');
    const filterText = document.querySelector('.filter-text');

    if (filterDropdownToggle && filterDropdownMenu) {
        // Toggle dropdown menu
        filterDropdownToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            filterDropdownMenu.classList.toggle('show');
            filterDropdownToggle.classList.toggle('active');
        });

        // Handle filter option clicks
        filterDropdownMenu.addEventListener('click', function(e) {
            if (e.target.classList.contains('filter-option')) {
                const filterType = e.target.dataset.filter;
                const filterLabel = e.target.textContent;
                
                // Update active filter option
                filterDropdownMenu.querySelectorAll('.filter-option').forEach(option => 
                    option.classList.remove('active')
                );
                e.target.classList.add('active');
                
                // Update dropdown button text
                filterText.textContent = filterLabel;
                
                // Apply filter
                filterPosts(filterType);
                
                // Close dropdown
                filterDropdownMenu.classList.remove('show');
                filterDropdownToggle.classList.remove('active');
            }
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', function(e) {
            if (!filterDropdownToggle.contains(e.target) && !filterDropdownMenu.contains(e.target)) {
                filterDropdownMenu.classList.remove('show');
                filterDropdownToggle.classList.remove('active');
            }
        });
    }

    // Handle summary dropdown filter functionality
    const summaryFilterDropdownToggle = document.getElementById('summary-filter-dropdown-toggle');
    const summaryFilterDropdownMenu = document.getElementById('summary-filter-dropdown-menu');
    const summaryFilterText = summaryFilterDropdownToggle ? summaryFilterDropdownToggle.querySelector('.filter-text') : null;

    if (summaryFilterDropdownToggle && summaryFilterDropdownMenu) {
        console.log('Summary filter dropdown found and initialized');
        
        // Toggle dropdown menu
        summaryFilterDropdownToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            console.log('Summary filter dropdown clicked');
            summaryFilterDropdownMenu.classList.toggle('show');
            summaryFilterDropdownToggle.classList.toggle('active');
        });

        // Handle filter option clicks
        summaryFilterDropdownMenu.addEventListener('click', function(e) {
            if (e.target.classList.contains('filter-option')) {
                const filterType = e.target.dataset.filter;
                const filterLabel = e.target.textContent;
                
                // Update active filter option
                summaryFilterDropdownMenu.querySelectorAll('.filter-option').forEach(option => 
                    option.classList.remove('active')
                );
                e.target.classList.add('active');
                
                // Update dropdown button text
                summaryFilterText.textContent = filterLabel;
                
                // Update summary statistics
                updateSummaryStats(filterType);
                
                // Close dropdown
                summaryFilterDropdownMenu.classList.remove('show');
                summaryFilterDropdownToggle.classList.remove('active');
            }
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', function(e) {
            if (!summaryFilterDropdownToggle.contains(e.target) && !summaryFilterDropdownMenu.contains(e.target)) {
                summaryFilterDropdownMenu.classList.remove('show');
                summaryFilterDropdownToggle.classList.remove('active');
            }
        });
    } else {
        console.log('Summary filter dropdown elements not found:', {
            toggle: summaryFilterDropdownToggle,
            menu: summaryFilterDropdownMenu
        });
    }

    // Function to update summary statistics based on filter
    function updateSummaryStats(filterType) {
        const allPosts = Array.from(document.querySelectorAll('.post'));
        let filteredPosts = allPosts;
        
        switch (filterType) {
            case 'saved':
                filteredPosts = allPosts.filter(post => post.dataset.saved === 'true');
                break;
            case 'unsaved':
                filteredPosts = allPosts.filter(post => post.dataset.saved === 'false');
                break;
            case 'all':
            default:
                filteredPosts = allPosts;
                break;
        }

        // Update total posts count
        const totalPostsCount = document.getElementById('total-posts-count');
        if (totalPostsCount) {
            totalPostsCount.textContent = filteredPosts.length;
        }

        // Calculate subreddit counts for filtered posts
        const subredditCounts = {};
        filteredPosts.forEach(post => {
            const subreddit = post.querySelector('.post-subreddit').textContent.replace('r/', '');
            subredditCounts[subreddit] = (subredditCounts[subreddit] || 0) + 1;
        });

        // Update subreddits count
        const subredditsCount = document.getElementById('subreddits-count');
        if (subredditsCount) {
            subredditsCount.textContent = Object.keys(subredditCounts).length;
        }

        // Update summary table
        const summaryTableBody = document.getElementById('summary-table-body');
        if (summaryTableBody) {
            summaryTableBody.innerHTML = '';
            
            const sortedSubreddits = Object.entries(subredditCounts)
                .sort(([,a], [,b]) => b - a);

            sortedSubreddits.forEach(([subreddit, count]) => {
                const percentage = filteredPosts.length > 0 ? ((count / filteredPosts.length) * 100).toFixed(1) : '0.0';
                const row = document.createElement('tr');
                row.dataset.subreddit = subreddit;
                row.dataset.count = count;
                row.dataset.percentage = percentage;
                
                row.innerHTML = `
                    <td>
                        <a href="#" class="subreddit-link" data-subreddit="${subreddit}">
                            r/${subreddit}
                        </a>
                    </td>
                    <td>${count}</td>
                    <td>${percentage}%</td>
                `;
                
                summaryTableBody.appendChild(row);
            });

            // Reattach subreddit link event listeners
            summaryTableBody.querySelectorAll('.subreddit-link').forEach(link => {
                link.addEventListener('click', async (e) => {
                    e.preventDefault();
                    const subreddit = link.dataset.subreddit;
                    
                    // Update active state
                    document.querySelectorAll('.subreddit-link').forEach(l => l.classList.remove('active'));
                    link.classList.add('active');

                    // Display posts in content pane
                    await displaySubredditPosts(subreddit);
                });
            });
        }
    }

    // Filter posts based on saved status
    function filterPosts(filterType) {
        const posts = document.querySelectorAll('.post');

        posts.forEach(post => {
            const isSaved = post.dataset.saved === 'true';

            switch (filterType) {
                case 'all':
                    post.classList.remove('hidden');
                    break;
                case 'saved':
                    post.classList.toggle('hidden', !isSaved);
                    break;
                case 'unsaved':
                    post.classList.toggle('hidden', isSaved);
                    break;
            }
        });
    }

    // Tab switching functionality
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');
    const postsPane = document.getElementById('posts-pane');
    const contentPane = document.getElementById('content-pane');
    const followingTab = document.getElementById('following-tab');
    const contentStandard = document.getElementById('content-standard');
    const contentFollowing = document.getElementById('content-following');

    // Store original posts content
    const originalPostsContent = document.getElementById('posts-tab').innerHTML;
    const originalContentStandardContent = contentStandard.innerHTML;

    function switchToTab(tabId) {
        // Remove active class from all tabs
        tabs.forEach(t => t.classList.remove('active'));

        // Add active class to clicked tab
        const selectedTab = document.querySelector(`[data-tab="${tabId}"]`);
        selectedTab.classList.add('active');

        // Hide all tab contents first
        document.getElementById('posts-tab').style.display = 'none';
        document.getElementById('summary-tab').style.display = 'none';
        followingTab.style.display = 'none';

        // Always show both panes (consistent layout)
        postsPane.style.display = 'block';
        contentPane.style.display = 'block';

        // Show selected tab content
        document.getElementById(`${tabId}-tab`).style.display = 'block';

        // Update keyboard navigation state
        keyboardState.enabled = (tabId === 'posts');
        keyboardState.selectedIndex = -1;
        clearKeyboardSelection();

        // Toggle content pane view based on tab
        if (tabId === 'following') {
            contentStandard.style.display = 'none';
            contentFollowing.style.display = 'block';

            // Load subreddits if not already loaded
            if (!document.querySelector('.following-subreddit-item')) {
                loadFollowedSubreddits();
            }
        } else {
            contentStandard.style.display = 'block';
            contentFollowing.style.display = 'none';

            if (tabId === 'posts') {
                // Restore original posts content
                document.getElementById('posts-tab').innerHTML = originalPostsContent;
                contentStandard.innerHTML = originalContentStandardContent;
                attachPostEventListeners();
            } else if (tabId === 'summary') {
                // Initialize summary filter dropdown
                initializeSummaryFilter();
            }
        }
    }

    // Function to initialize summary filter dropdown
    function initializeSummaryFilter() {
        const summaryFilterDropdownToggle = document.getElementById('summary-filter-dropdown-toggle');
        const summaryFilterDropdownMenu = document.getElementById('summary-filter-dropdown-menu');
        const summaryFilterText = summaryFilterDropdownToggle ? summaryFilterDropdownToggle.querySelector('.filter-text') : null;

        if (summaryFilterDropdownToggle && summaryFilterDropdownMenu) {
            console.log('Initializing summary filter dropdown');
            
            // Remove existing event listeners to prevent duplicates
            summaryFilterDropdownToggle.replaceWith(summaryFilterDropdownToggle.cloneNode(true));
            summaryFilterDropdownMenu.replaceWith(summaryFilterDropdownMenu.cloneNode(true));
            
            // Get fresh references after cloning
            const newToggle = document.getElementById('summary-filter-dropdown-toggle');
            const newMenu = document.getElementById('summary-filter-dropdown-menu');
            const newText = newToggle ? newToggle.querySelector('.filter-text') : null;

            if (newToggle && newMenu) {
                // Toggle dropdown menu
                newToggle.addEventListener('click', function(e) {
                    e.stopPropagation();
                    console.log('Summary filter dropdown clicked');
                    newMenu.classList.toggle('show');
                    newToggle.classList.toggle('active');
                });

                // Handle filter option clicks
                newMenu.addEventListener('click', function(e) {
                    if (e.target.classList.contains('filter-option')) {
                        const filterType = e.target.dataset.filter;
                        const filterLabel = e.target.textContent;
                        
                        // Update active filter option
                        newMenu.querySelectorAll('.filter-option').forEach(option => 
                            option.classList.remove('active')
                        );
                        e.target.classList.add('active');
                        
                        // Update dropdown button text
                        newText.textContent = filterLabel;
                        
                        // Update summary statistics
                        updateSummaryStats(filterType);
                        
                        // Close dropdown
                        newMenu.classList.remove('show');
                        newToggle.classList.remove('active');
                    }
                });

                // Close dropdown when clicking outside
                document.addEventListener('click', function(e) {
                    if (!newToggle.contains(e.target) && !newMenu.contains(e.target)) {
                        newMenu.classList.remove('show');
                        newToggle.classList.remove('active');
                    }
                });
            }
        } else {
            console.log('Summary filter dropdown elements not found during initialization');
        }
    }

    // Add click handlers to tabs
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.getAttribute('data-tab');
            switchToTab(tabId);
        });
    });

    function attachPostEventListeners() {
        // Reattach event listeners to posts
        document.querySelectorAll('.post').forEach(post => {
            post.addEventListener('click', function(e) {
                if (!e.target.classList.contains('unsave-button') && !e.target.classList.contains('saved-toggle')) {
                    loadPostContent(this.dataset.postId, contentStandard);
                }
            });
        });

        // Reattach unsave button listeners
        document.querySelectorAll('.unsave-button').forEach(button => {
            button.addEventListener('click', function(e) {
                e.stopPropagation();
                if (confirm('Are you sure you want to unsave this post?')) {
                    unsavePost(this.dataset.postId, this.closest('.post'));
                }
            });
        });

        // Reattach saved toggle button listeners
        document.querySelectorAll('.saved-toggle').forEach(button => {
            button.addEventListener('click', function(e) {
                e.stopPropagation();
                const postId = this.dataset.postId;
                const isCurrentlySaved = this.classList.contains('saved');
                
                if (isCurrentlySaved) {
                    // Unmark as saved
                    fetch(`/api/unmark-saved/${postId}`, { method: 'POST' })
                        .then(response => response.json())
                        .then(data => {
                            if (data.success) {
                                this.classList.remove('saved');
                                this.classList.add('not-saved');
                                this.textContent = 'Mark Saved';
                                this.closest('.post').dataset.saved = 'false';
                            }
                        })
                        .catch(error => console.error('Error:', error));
                } else {
                    // Mark as saved
                    fetch(`/api/mark-saved/${postId}`, { method: 'POST' })
                        .then(response => response.json())
                        .then(data => {
                            if (data.success) {
                                this.classList.remove('not-saved');
                                this.classList.add('saved');
                                this.textContent = '✓ Saved';
                                this.closest('.post').dataset.saved = 'true';
                            }
                        })
                        .catch(error => console.error('Error:', error));
                }
            });
        });

        // Reattach filter toggle listeners
        document.querySelectorAll('.filter-toggle').forEach(button => {
            button.addEventListener('click', function(e) {
                const filterType = this.dataset.filter;
                
                // Update active filter button
                document.querySelectorAll('.filter-toggle').forEach(btn => btn.classList.remove('active'));
                this.classList.add('active');
                
                // Apply filter
                filterPosts(filterType);
            });
        });

        // Reattach dropdown filter functionality
        const filterDropdownToggle = document.getElementById('filter-dropdown-toggle');
        const filterDropdownMenu = document.getElementById('filter-dropdown-menu');
        const filterText = document.querySelector('.filter-text');

        if (filterDropdownToggle && filterDropdownMenu) {
            // Toggle dropdown menu
            filterDropdownToggle.addEventListener('click', function(e) {
                e.stopPropagation();
                filterDropdownMenu.classList.toggle('show');
                filterDropdownToggle.classList.toggle('active');
            });

            // Handle filter option clicks
            filterDropdownMenu.addEventListener('click', function(e) {
                if (e.target.classList.contains('filter-option')) {
                    const filterType = e.target.dataset.filter;
                    const filterLabel = e.target.textContent;
                    
                    // Update active filter option
                    filterDropdownMenu.querySelectorAll('.filter-option').forEach(option => 
                        option.classList.remove('active')
                    );
                    e.target.classList.add('active');
                    
                    // Update dropdown button text
                    filterText.textContent = filterLabel;
                    
                    // Apply filter
                    filterPosts(filterType);
                    
                    // Close dropdown
                    filterDropdownMenu.classList.remove('show');
                    filterDropdownToggle.classList.remove('active');
                }
            });

            // Close dropdown when clicking outside
            document.addEventListener('click', function(e) {
                if (!filterDropdownToggle.contains(e.target) && !filterDropdownMenu.contains(e.target)) {
                    filterDropdownMenu.classList.remove('show');
                    filterDropdownToggle.classList.remove('active');
                }
            });
        }

        // Reattach summary dropdown filter functionality
        const summaryFilterDropdownToggle = document.getElementById('summary-filter-dropdown-toggle');
        const summaryFilterDropdownMenu = document.getElementById('summary-filter-dropdown-menu');
        const summaryFilterText = summaryFilterDropdownToggle ? summaryFilterDropdownToggle.querySelector('.filter-text') : null;

        if (summaryFilterDropdownToggle && summaryFilterDropdownMenu) {
            // Toggle dropdown menu
            summaryFilterDropdownToggle.addEventListener('click', function(e) {
                e.stopPropagation();
                summaryFilterDropdownMenu.classList.toggle('show');
                summaryFilterDropdownToggle.classList.toggle('active');
            });

            // Handle filter option clicks
            summaryFilterDropdownMenu.addEventListener('click', function(e) {
                if (e.target.classList.contains('filter-option')) {
                    const filterType = e.target.dataset.filter;
                    const filterLabel = e.target.textContent;
                    
                    // Update active filter option
                    summaryFilterDropdownMenu.querySelectorAll('.filter-option').forEach(option => 
                        option.classList.remove('active')
                    );
                    e.target.classList.add('active');
                    
                    // Update dropdown button text
                    summaryFilterText.textContent = filterLabel;
                    
                    // Update summary statistics
                    updateSummaryStats(filterType);
                    
                    // Close dropdown
                    summaryFilterDropdownMenu.classList.remove('show');
                    summaryFilterDropdownToggle.classList.remove('active');
                }
            });

            // Close dropdown when clicking outside
            document.addEventListener('click', function(e) {
                if (!summaryFilterDropdownToggle.contains(e.target) && !summaryFilterDropdownMenu.contains(e.target)) {
                    summaryFilterDropdownMenu.classList.remove('show');
                    summaryFilterDropdownToggle.classList.remove('active');
                }
            });
        }

        // Initialize summary filter if we're on the summary tab
        if (document.getElementById('summary-tab').style.display !== 'none') {
            initializeSummaryFilter();
        }
    }

    // Store all posts data
    const postElements = document.querySelectorAll('.post');
    allPosts = Array.from(postElements).map(post => ({
        id: post.dataset.postId,
        title: post.querySelector('.post-title').textContent,
        subreddit: post.querySelector('.post-subreddit').textContent.replace('r/', ''),
        score: post.querySelector('.post-meta span').textContent.replace('⬆️ ', ''),
        created_utc: post.querySelector('.post-meta span:nth-child(2)').textContent.replace('⏰ ', ''),
        permalink: post.querySelector('.post-link').href
    }));

    // Handle subreddit clicks in summary tab
    document.querySelectorAll('.subreddit-link').forEach(link => {
        link.addEventListener('click', async (e) => {
            e.preventDefault();
            const subreddit = link.dataset.subreddit;
            
            // Update active state
            document.querySelectorAll('.subreddit-link').forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            // Display posts in content pane
            await displaySubredditPosts(subreddit);
        });
    });

    // Initialize Following tab filter dropdowns
    initializeFollowingFilters();

    // Initialize keyboard navigation
    document.addEventListener('keydown', handleKeyboardNavigation);

    // Initialize with Summary tab active
    switchToTab('summary');
});

// Initialize Following tab filter dropdowns
function initializeFollowingFilters() {
    // Time filter dropdown
    const timeToggle = document.getElementById('following-time-filter-toggle');
    const timeMenu = document.getElementById('following-time-filter-menu');
    const timeText = timeToggle ? timeToggle.querySelector('.filter-text') : null;

    if (timeToggle && timeMenu) {
        timeToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            timeMenu.classList.toggle('show');
            timeToggle.classList.toggle('active');
            // Close count dropdown if open
            const countMenu = document.getElementById('following-count-filter-menu');
            const countToggle = document.getElementById('following-count-filter-toggle');
            if (countMenu) countMenu.classList.remove('show');
            if (countToggle) countToggle.classList.remove('active');
        });

        timeMenu.addEventListener('click', (e) => {
            if (e.target.classList.contains('filter-option')) {
                const filterValue = e.target.dataset.filter;

                timeMenu.querySelectorAll('.filter-option').forEach(opt =>
                    opt.classList.remove('active'));
                e.target.classList.add('active');

                // Map display text
                const displayText = {
                    'day': 'Day',
                    'week': 'Week',
                    'month': 'Month',
                    'year': 'Year',
                    'all': 'All Time'
                };
                timeText.textContent = displayText[filterValue];

                followingState.timeFilter = filterValue;

                // Reload posts if subreddit selected
                if (followingState.selectedSubreddit) {
                    loadTopPosts(followingState.selectedSubreddit);
                }

                timeMenu.classList.remove('show');
                timeToggle.classList.remove('active');
            }
        });
    }

    // Count filter dropdown
    const countToggle = document.getElementById('following-count-filter-toggle');
    const countMenu = document.getElementById('following-count-filter-menu');
    const countText = countToggle ? countToggle.querySelector('.filter-text') : null;

    if (countToggle && countMenu) {
        countToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            countMenu.classList.toggle('show');
            countToggle.classList.toggle('active');
            // Close time dropdown if open
            if (timeMenu) timeMenu.classList.remove('show');
            if (timeToggle) timeToggle.classList.remove('active');
        });

        countMenu.addEventListener('click', (e) => {
            if (e.target.classList.contains('filter-option')) {
                const filterValue = parseInt(e.target.dataset.filter, 10);

                countMenu.querySelectorAll('.filter-option').forEach(opt =>
                    opt.classList.remove('active'));
                e.target.classList.add('active');

                countText.textContent = `${filterValue} posts`;
                followingState.postCount = filterValue;

                // Reload posts if subreddit selected
                if (followingState.selectedSubreddit) {
                    loadTopPosts(followingState.selectedSubreddit);
                }

                countMenu.classList.remove('show');
                countToggle.classList.remove('active');
            }
        });
    }

    // Close dropdowns on outside click
    document.addEventListener('click', (e) => {
        if (timeToggle && timeMenu &&
            !timeToggle.contains(e.target) && !timeMenu.contains(e.target)) {
            timeMenu.classList.remove('show');
            timeToggle.classList.remove('active');
        }
        if (countToggle && countMenu &&
            !countToggle.contains(e.target) && !countMenu.contains(e.target)) {
            countMenu.classList.remove('show');
            countToggle.classList.remove('active');
        }
    });
}

function showLoading() {
    const contentPane = document.getElementById('content-pane');
    contentPane.innerHTML = '<div class="loading">Loading...</div>';
}

// Unified loadPostContent function that works for both tabs
async function loadPostContent(postId, targetPane) {
    targetPane.innerHTML = '<div class="loading">Loading post content...</div>';

    try {
        const response = await fetch(`/post/${postId}`);
        const data = await response.json();

        if (data.error) {
            targetPane.innerHTML = `<div class="error">Error: ${data.error}</div>`;
            return;
        }

        targetPane.innerHTML = data.html;

        // Lazy load images
        const images = targetPane.querySelectorAll('img[data-src]');
        images.forEach(img => {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
        });
    } catch (error) {
        targetPane.innerHTML = `<div class="error">Error loading post: ${error.message}</div>`;
    }
}

function unsavePost(postId, postElement) {
    const button = postElement.querySelector('.unsave-button');
    button.disabled = true;
    button.textContent = 'Unsaving...';
    
    fetch(`/unsave/${postId}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            postElement.style.opacity = '0.5';
            postElement.style.pointerEvents = 'none';
            setTimeout(() => {
                postElement.remove();
            }, 500);
        } else {
            button.disabled = false;
            button.textContent = 'Unsave';
            alert('Failed to unsave post. Please try again.');
        }
    })
    .catch(error => {
        button.disabled = false;
        button.textContent = 'Unsave';
        alert('Failed to unsave post. Please try again.');
    });
}

// Function to get saved status for a post
async function getSavedStatus(postId) {
    try {
        const response = await fetch(`/api/saved-status/${postId}`);
        const data = await response.json();
        return data.saved;
    } catch (error) {
        console.error('Error getting saved status:', error);
        return false;
    }
}

// Function to display posts from a specific subreddit
async function displaySubredditPosts(subreddit) {
    const contentStandard = document.getElementById('content-standard');
    const filteredPosts = allPosts.filter(post => post.subreddit === subreddit);
    
    let html = `
        <div class="subreddit-header">
            <h2>Posts from r/${subreddit}</h2>
            <p class="post-count">${filteredPosts.length} posts</p>
        </div>
        <div class="subreddit-posts">
    `;

    // Get saved status for all posts
    const savedStatusPromises = filteredPosts.map(post => getSavedStatus(post.id));
    const savedStatuses = await Promise.all(savedStatusPromises);

    filteredPosts.forEach((post, index) => {
        const isSaved = savedStatuses[index];
        html += `
            <div class="post" data-post-id="${post.id}" data-saved="${isSaved}">
                <h3 class="post-title">${post.title}</h3>
                <div class="post-meta">
                    <span>⬆️ ${post.score}</span>
                    <span>⏰ ${post.created_utc}</span>
                </div>
                <div class="post-actions">
                    <a href="${post.permalink}" class="post-link" target="_blank">View on Reddit</a>
                    <button class="saved-toggle ${isSaved ? 'saved' : 'not-saved'}" data-post-id="${post.id}">
                        ${isSaved ? '✓ Saved' : 'Mark Saved'}
                    </button>
                    <button class="unsave-button" data-post-id="${post.id}">Unsave</button>
                </div>
            </div>
        `;
    });

    html += '</div>';
    contentStandard.innerHTML = html;

    // Reattach event listeners to the newly created posts
    contentStandard.querySelectorAll('.post').forEach(post => {
        post.addEventListener('click', function(e) {
            if (!e.target.classList.contains('unsave-button') && !e.target.classList.contains('saved-toggle')) {
                loadPostContent(this.dataset.postId, contentStandard);
            }
        });
    });

    // Reattach unsave button listeners
    contentStandard.querySelectorAll('.unsave-button').forEach(button => {
        button.addEventListener('click', function(e) {
            e.stopPropagation();
            if (confirm('Are you sure you want to unsave this post?')) {
                unsavePost(this.dataset.postId, this.closest('.post'));
            }
        });
    });

    // Reattach saved toggle button listeners
    contentStandard.querySelectorAll('.saved-toggle').forEach(button => {
        button.addEventListener('click', function(e) {
            e.stopPropagation();
            const postId = this.dataset.postId;
            const isCurrentlySaved = this.classList.contains('saved');
            
            if (isCurrentlySaved) {
                // Unmark as saved
                fetch(`/api/unmark-saved/${postId}`, { method: 'POST' })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            this.classList.remove('saved');
                            this.classList.add('not-saved');
                            this.textContent = 'Mark Saved';
                            this.closest('.post').dataset.saved = 'false';
                        }
                    })
                    .catch(error => console.error('Error:', error));
            } else {
                // Mark as saved
                fetch(`/api/mark-saved/${postId}`, { method: 'POST' })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            this.classList.remove('not-saved');
                            this.classList.add('saved');
                            this.textContent = '✓ Saved';
                            this.closest('.post').dataset.saved = 'true';
                        }
                    })
                    .catch(error => console.error('Error:', error));
            }
        });
    });
}

// Load followed subreddits
async function loadFollowedSubreddits() {
    const subredditList = document.querySelector('.following-subreddit-list');
    subredditList.innerHTML = '<div class="loading">Loading subreddits...</div>';

    try {
        const response = await fetch('/api/followed_subreddits');
        const subreddits = await response.json();

        if (subreddits.error) {
            subredditList.innerHTML = `<div class="error">Error: ${subreddits.error}</div>`;
            return;
        }

        subredditList.innerHTML = subreddits.map(subreddit => `
            <div class="following-subreddit-item" data-subreddit="${subreddit.name}">
                <div class="following-subreddit-icon" style="background-image: url('${subreddit.icon_img || ''}')"></div>
                <div class="following-subreddit-info">
                    <div class="following-subreddit-name">r/${subreddit.name}</div>
                </div>
                <div class="following-subreddit-subscribers">${formatSubscriberCount(subreddit.subscribers)}</div>
            </div>
        `).join('');

        // Add click handlers
        document.querySelectorAll('.following-subreddit-item').forEach(item => {
            item.addEventListener('click', () => {
                document.querySelectorAll('.following-subreddit-item').forEach(i => i.classList.remove('active'));
                item.classList.add('active');
                followingState.selectedSubreddit = item.dataset.subreddit;
                loadTopPosts(item.dataset.subreddit);
            });
        });
    } catch (error) {
        subredditList.innerHTML = `<div class="error">Error loading subreddits: ${error.message}</div>`;
    }
}

// Format subscriber count (e.g., 1.2M, 500K)
function formatSubscriberCount(count) {
    if (!count) return '';
    if (count >= 1000000) {
        return (count / 1000000).toFixed(1) + 'M';
    } else if (count >= 1000) {
        return (count / 1000).toFixed(0) + 'K';
    }
    return count.toString();
}

// Load top posts for a subreddit
async function loadTopPosts(subreddit) {
    const postsContainer = document.querySelector('.following-posts-list');
    const contentContainer = document.querySelector('.following-post-content');
    postsContainer.innerHTML = '<div class="loading">Loading top posts...</div>';
    contentContainer.innerHTML = '<div class="placeholder-message">Select a post to view its content</div>';

    try {
        // Use filter state for API call
        const url = `/api/top_posts/${subreddit}?time=${followingState.timeFilter}&limit=${followingState.postCount}`;
        const response = await fetch(url);
        const posts = await response.json();

        if (posts.error) {
            postsContainer.innerHTML = `<div class="error">Error: ${posts.error}</div>`;
            return;
        }

        // Get saved status for all posts
        const savedStatusPromises = posts.map(post => getSavedStatus(post.id));
        const savedStatuses = await Promise.all(savedStatusPromises);

        // Time filter display text
        const timeDisplayText = {
            'day': 'today',
            'week': 'this week',
            'month': 'this month',
            'year': 'this year',
            'all': 'all time'
        };

        postsContainer.innerHTML = `
            <div class="following-posts-header">
                <h3>Top posts from r/${subreddit}</h3>
                <p class="post-count">${posts.length} posts from ${timeDisplayText[followingState.timeFilter] || 'this week'}</p>
            </div>
            <div class="following-posts-items">
                ${posts.map((post, index) => {
                    const isSaved = savedStatuses[index];
                    return `
                        <div class="top-post" data-post-id="${post.id}" data-saved="${isSaved}">
                            <h3 class="top-post-title">${post.title}</h3>
                            <div class="top-post-meta">
                                <span>⬆️ ${post.score}</span>
                                <span>💬 ${post.num_comments}</span>
                                <span>⏰ ${new Date(post.created_utc * 1000).toLocaleDateString()}</span>
                            </div>
                            <div class="post-actions">
                                <a href="https://reddit.com${post.permalink}" class="post-link" target="_blank">View on Reddit</a>
                                <button class="saved-toggle ${isSaved ? 'saved' : 'not-saved'}" data-post-id="${post.id}">
                                    ${isSaved ? '✓ Saved' : 'Mark Saved'}
                                </button>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;

        // Add click handlers for top posts
        postsContainer.querySelectorAll('.top-post').forEach(post => {
            post.addEventListener('click', function(e) {
                if (!e.target.classList.contains('saved-toggle') && !e.target.classList.contains('post-link')) {
                    document.querySelectorAll('.top-post').forEach(p => p.classList.remove('active'));
                    post.classList.add('active');
                    loadPostContent(post.dataset.postId, contentContainer);
                }
            });
        });

        // Add saved toggle button listeners
        postsContainer.querySelectorAll('.saved-toggle').forEach(button => {
            button.addEventListener('click', function(e) {
                e.stopPropagation();
                const postId = this.dataset.postId;
                const isCurrentlySaved = this.classList.contains('saved');

                if (isCurrentlySaved) {
                    // Unmark as saved
                    fetch(`/api/unmark-saved/${postId}`, { method: 'POST' })
                        .then(response => response.json())
                        .then(data => {
                            if (data.success) {
                                this.classList.remove('saved');
                                this.classList.add('not-saved');
                                this.textContent = 'Mark Saved';
                                this.closest('.top-post').dataset.saved = 'false';
                            }
                        })
                        .catch(error => console.error('Error:', error));
                } else {
                    // Mark as saved
                    fetch(`/api/mark-saved/${postId}`, { method: 'POST' })
                        .then(response => response.json())
                        .then(data => {
                            if (data.success) {
                                this.classList.remove('not-saved');
                                this.classList.add('saved');
                                this.textContent = '✓ Saved';
                                this.closest('.top-post').dataset.saved = 'true';
                            }
                        })
                        .catch(error => console.error('Error:', error));
                }
            });
        });
    } catch (error) {
        postsContainer.innerHTML = `<div class="error">Error loading posts: ${error.message}</div>`;
    }
}

// ============================================
// KEYBOARD NAVIGATION
// ============================================

function handleKeyboardNavigation(e) {
    // Only handle if keyboard nav is enabled (Saved Posts tab)
    if (!keyboardState.enabled) return;

    // Don't handle if user is typing in an input
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const posts = document.querySelectorAll('#posts-tab .post');
    if (posts.length === 0) return;

    switch (e.key) {
        case 'j': // Move down
            e.preventDefault();
            if (keyboardState.selectedIndex < posts.length - 1) {
                keyboardState.selectedIndex++;
            } else {
                keyboardState.selectedIndex = 0; // Wrap to top
            }
            updateKeyboardSelection(posts);
            break;

        case 'k': // Move up
            e.preventDefault();
            if (keyboardState.selectedIndex > 0) {
                keyboardState.selectedIndex--;
            } else {
                keyboardState.selectedIndex = posts.length - 1; // Wrap to bottom
            }
            updateKeyboardSelection(posts);
            break;

        case 'Enter': // Open selected post
            e.preventDefault();
            if (keyboardState.selectedIndex >= 0 && keyboardState.selectedIndex < posts.length) {
                const selectedPost = posts[keyboardState.selectedIndex];
                const postId = selectedPost.dataset.postId;
                const contentStandard = document.getElementById('content-standard');
                loadPostContent(postId, contentStandard);
            }
            break;

        case 'Escape': // Clear selection
            e.preventDefault();
            keyboardState.selectedIndex = -1;
            clearKeyboardSelection();
            // Reset content pane to placeholder
            const contentStandard = document.getElementById('content-standard');
            contentStandard.innerHTML = '<div class="placeholder-message">Select a post to view its content and comments</div>';
            break;
    }
}

function updateKeyboardSelection(posts) {
    // Remove selection from all posts
    clearKeyboardSelection();

    // Add selection to current post
    if (keyboardState.selectedIndex >= 0 && keyboardState.selectedIndex < posts.length) {
        const selectedPost = posts[keyboardState.selectedIndex];
        selectedPost.classList.add('keyboard-selected');

        // Scroll into view if needed
        selectedPost.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function clearKeyboardSelection() {
    document.querySelectorAll('.post.keyboard-selected').forEach(post => {
        post.classList.remove('keyboard-selected');
    });
}