import { useState, useEffect, useContext } from 'react'
import CommunityApiService, { setTokenExpirationCallback } from '../services/communityApi'
import { UserContext } from '../context/UserContext'
import { useError } from '../context/ErrorContext'

const Community = () => {
  const { user } = useContext(UserContext)
  const { showTokenExpired, showError, showSuccess } = useError()
  const [posts, setPosts] = useState([])

  const [newPost, setNewPost] = useState({
    title: '',
    content: '',
    category: '',
    isAnonymous: false,
    tags: ''
  })

  const [showNewPostForm, setShowNewPostForm] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [openDropdown, setOpenDropdown] = useState(null)
  const [showComments, setShowComments] = useState({})
  const [commentText, setCommentText] = useState({})
  const [postComments, setPostComments] = useState({})
  const [likedPosts, setLikedPosts] = useState(new Set())

  const categories = ['All', 'Home Remedies', 'Support', 'Wellness Tips', 'Nutrition', 'Mental Health', 'Exercise']

  // Load posts and user likes on component mount
  useEffect(() => {
    // Set up token expiration callback
    setTokenExpirationCallback((message) => {
      showTokenExpired(message);
    });

    const loadPosts = async () => {
      try {
        console.log('📥 Loading posts from database...')
        const response = await CommunityApiService.getAllPosts()
        console.log('✅ Posts loaded:', response)
        
        // The API returns the array directly (backend sends array, apiClient wraps it, getAllPosts unwraps it)
        const postsArray = Array.isArray(response) ? response : (response.data || [])
        console.log('📝 Posts array:', postsArray)
        setPosts(postsArray)
        
        // Load user's liked posts if logged in
        if (user) {
          try {
            const likesResponse = await CommunityApiService.getUserLikes()
            console.log('✅ User likes loaded:', likesResponse)
            const likedPostIds = (likesResponse.data || likesResponse || []).map(like => like.post_id)
            setLikedPosts(new Set(likedPostIds))
          } catch (likesError) {
            // If token expired, the callback will handle it, just return early
            if (likesError.message && (
              likesError.message.includes('Token has expired') || 
              likesError.message.includes('Unauthorized') ||
              likesError.message.includes('jwt expired')
            )) {
              console.log('🔐 Token expired while loading likes, callback will handle redirect');
              return; // Don't continue processing
            }
            // For other errors, just log and continue
            console.warn('⚠️ Failed to load user likes:', likesError);
          }
        }
      } catch (error) {
        console.error('❌ Error loading posts:', error)
        // If token expired, the callback will handle it, just return early
        if (error.message && (
          error.message.includes('Token has expired') || 
          error.message.includes('Unauthorized') ||
          error.message.includes('jwt expired')
        )) {
          console.log('🔐 Token expired while loading posts, callback will handle redirect');
          return; // Don't set empty posts array
        }
        setPosts([]) // Set empty array on error to avoid undefined
      }
    }

    loadPosts()
  }, [user, showTokenExpired])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openDropdown !== null && !event.target.closest('.position-relative')) {
        setOpenDropdown(null)
      }
    }

    document.addEventListener('click', handleClickOutside)
    return () => {
      document.removeEventListener('click', handleClickOutside)
    }
  }, [openDropdown])

  const filteredPosts = selectedCategory === 'All' 
    ? posts 
    : posts.filter(post => post.category === selectedCategory)

  const handleNewPost = async (e) => {
    e.preventDefault()
    
    if (!user) {
      showError('Please log in to create a post', 'warning')
      return
    }
    
    if (newPost.title.trim() && newPost.content.trim() && newPost.category) {
      try {
        // Parse tags if they exist
        const tagsArray = newPost.tags 
          ? newPost.tags.split(',').map(tag => tag.trim()).filter(tag => tag)
          : []
        
        const postData = {
          title: newPost.title,
          content: newPost.content,
          category: newPost.category,
          is_anonymous: newPost.isAnonymous,
          tags: tagsArray
        }
        
        console.log('Sending post data to API:', postData)
        const createdPost = await CommunityApiService.createPost(postData)
        console.log('Post created successfully:', createdPost)
        
        // Add the new post to the local state
        const newPostWithDetails = {
          ...createdPost,
          author_name: newPost.isAnonymous ? 'Anonymous' : user.full_name,
          likes_count: 0,
          comments_count: 0
        }
        setPosts([newPostWithDetails, ...posts])
        
        // Reset form and close
        setNewPost({ title: '', content: '', category: '', isAnonymous: false, tags: '' })
        setShowNewPostForm(false)
        
        showSuccess('Post created successfully!')
      } catch (err) {
        console.error('Error creating post:', err)
        showError('Failed to create post. Please try again.')
      }
    }
  }

  const handleLike = async (postId) => {
    if (!user) {
      showError('Please log in to like posts', 'warning')
      return
    }
    
    try {
      console.log('👍 Toggling like for post:', postId)
      const result = await CommunityApiService.toggleLike(postId)
      console.log('✅ Like toggled successfully:', result)
      
      // Update liked posts set
      setLikedPosts(prev => {
        const newSet = new Set(prev)
        if (result.action === 'liked') {
          newSet.add(postId)
        } else {
          newSet.delete(postId)
        }
        return newSet
      })
      
      // Update post likes count in local state
      setPosts(posts.map(post => 
        post.id === postId 
          ? { ...post, likes_count: result.likes }
          : post
      ))
    } catch (err) {
      console.error('❌ Error toggling like:', err)
      // Don't show alert if token expired (user will be redirected automatically)
      if (!err.message?.includes('Token has expired')) {
        showError('Failed to update like. Please try again.')
      }
    }
  }

  const handleDelete = async (postId) => {
    if (!user) return
    
    // Close dropdown first
    setOpenDropdown(null)
    
    if (window.confirm('Are you sure you want to delete this post?')) {
      try {
        console.log('🗑️ Deleting post:', postId)
        await CommunityApiService.deletePost(postId)
        console.log('✅ Post deleted successfully')
        
        // Remove from local state
        setPosts(posts.filter(post => post.id !== postId))
        showSuccess('Post deleted successfully!')
      } catch (err) {
        console.error('❌ Error deleting post:', err)
        // Don't show alert if token expired (user will be redirected automatically)
        if (!err.message?.includes('Token has expired')) {
          showError('Failed to delete post. Please try again.')
        }
      }
    }
  }

  const toggleDropdown = (postId) => {
    setOpenDropdown(openDropdown === postId ? null : postId)
  }

  const handleReport = (postId) => {
    showSuccess(`Post reported. Thank you for helping keep our community safe!`)
    setOpenDropdown(null)
  }

  const handleComment = async (postId) => {
    const isShowing = showComments[postId]
    
    // Toggle the comments section
    setShowComments(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }))
    
    // Fetch comments from database when opening the section
    if (!isShowing && !postComments[postId]) {
      try {
        console.log('💬 Fetching comments for post:', postId)
        const comments = await CommunityApiService.getComments(postId)
        console.log('✅ Comments fetched:', comments)
        setPostComments(prev => ({
          ...prev,
          [postId]: comments
        }))
      } catch (err) {
        console.error('❌ Error fetching comments:', err)
      }
    }
  }

  const handleShare = (postId) => {
    const post = posts.find(p => p.id === postId)
    if (navigator.share) {
      navigator.share({
        title: post.title,
        text: post.content,
        url: window.location.href
      }).catch(console.error)
    } else {
      // Fallback for browsers that don't support Web Share API
      navigator.clipboard.writeText(`${post.title}\n\n${post.content}\n\nShared from Maitri Community: ${window.location.href}`)
        .then(() => showSuccess('Post copied to clipboard!'))
        .catch(() => showError('Unable to share. Please copy the URL manually.'))
    }
  }

  const handlePostComment = async (postId) => {
    if (!user) {
      showError('Please log in to comment', 'warning')
      return
    }
    
    const comment = commentText[postId]?.trim()
    if (comment) {
      try {
        console.log('💬 Posting comment for post:', postId)
        const newComment = await CommunityApiService.addComment(postId, comment)
        console.log('✅ Comment posted successfully:', newComment)
        
        // Add the author name to the comment
        const commentWithAuthor = {
          ...newComment,
          author_name: user.full_name || user.name
        }
        
        // Update local state with the new comment
        setPostComments(prev => ({
          ...prev,
          [postId]: [...(prev[postId] || []), commentWithAuthor]
        }))
        
        // Update the comments count for the post
        setPosts(posts.map(post => 
          post.id === postId 
            ? { ...post, comments_count: (post.comments_count || 0) + 1 }
            : post
        ))
        
        // Clear the comment text
        setCommentText(prev => ({
          ...prev,
          [postId]: ''
        }))
      } catch (err) {
        console.error('❌ Error posting comment:', err)
        // Don't show alert if token expired (user will be redirected automatically)
        if (!err.message?.includes('Token has expired')) {
          showError('Failed to post comment. Please try again.')
        }
      }
    }
  }

  const getCategoryColor = (category) => {
    const colors = {
      'Home Remedies': 'success',
      'Support': 'primary',
      'Wellness Tips': 'info',
      'Nutrition': 'warning',
      'Mental Health': 'secondary',
      'Exercise': 'danger'
    }
    return colors[category] || 'primary'
  }

  const getAvatar = (authorName) => {
    if (!authorName || authorName === 'Anonymous') return 'A'
    const names = authorName.split(' ')
    if (names.length >= 2) {
      return names[0][0] + names[1][0]
    }
    return authorName.substring(0, 2).toUpperCase()
  }

  const formatTime = (timestamp) => {
    const now = new Date()
    const postTime = new Date(timestamp)
    const diffMs = now - postTime
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
    return postTime.toLocaleDateString()
  }

  return (
    <>
      {/* Header Section */}
      <section className="hero-section community-hero">
        <div className="container-fluid">
          <div className="text-center" style={{paddingTop: '40px'}}>
            <h1 className="display-4 fw-bold mb-4">Women's <span className="text-pink">Community</span></h1>
            <p className="lead">Share experiences and home remedies with other women</p>
          </div>
        </div>
      </section>

      {/* Community Features */}
      <section className="py-3 bg-light">
        <div className="container-fluid">
          <div className="row g-3">
            <div className="col-md-3 text-center">
              <i className="fas fa-users text-pink"></i>
              <small className="ms-2">Safe Community</small>
            </div>
            <div className="col-md-3 text-center">
              <i className="fas fa-user-secret text-pink"></i>
              <small className="ms-2">Anonymous Posting</small>
            </div>
            <div className="col-md-3 text-center">
              <i className="fas fa-heart text-pink"></i>
              <small className="ms-2">Peer Support</small>
            </div>
            <div className="col-md-3 text-center">
              <i className="fas fa-leaf text-pink"></i>
              <small className="ms-2">Natural Remedies</small>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-5">
        <div className="container-fluid">
          <div className="row">
            {/* Sidebar */}
            <div className="col-lg-3 mb-4">
              <div className="community-sidebar">
                {/* New Post Button */}
                <button 
                  className="btn btn-primary w-100 mb-4"
                  onClick={() => setShowNewPostForm(true)}
                >
                  <i className="fas fa-plus me-2"></i>
                  Share Your Story
                </button>

                {/* Categories */}
                <div className="card mb-4">
                  <div className="card-header">
                    <h6 className="mb-0">Categories</h6>
                  </div>
                  <div className="card-body p-2">
                    {categories.map(category => (
                      <button
                        key={category}
                        className={`btn btn-sm w-100 mb-2 ${selectedCategory === category ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => setSelectedCategory(category)}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Community Guidelines */}
                <div className="card">
                  <div className="card-header">
                    <h6 className="mb-0">Community Guidelines</h6>
                  </div>
                  <div className="card-body">
                    <ul className="list-unstyled small">
                      <li className="mb-2">
                        <i className="fas fa-check text-success me-2"></i>
                        Be respectful and supportive
                      </li>
                      <li className="mb-2">
                        <i className="fas fa-check text-success me-2"></i>
                        Share evidence-based information
                      </li>
                      <li className="mb-2">
                        <i className="fas fa-check text-success me-2"></i>
                        Respect privacy and anonymity
                      </li>
                      <li className="mb-0">
                        <i className="fas fa-check text-success me-2"></i>
                        Consult professionals for medical advice
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Posts Feed */}
            <div className="col-lg-9">
              {/* New Post Form Modal */}
              {showNewPostForm && (
                <div className="card mb-4">
                  <div className="card-header d-flex justify-content-between align-items-center">
                    <h6 className="mb-0">Share Your Story</h6>
                    <button 
                      className="btn-close"
                      onClick={() => setShowNewPostForm(false)}
                    ></button>
                  </div>
                  <div className="card-body">
                    <form onSubmit={handleNewPost}>
                      <div className="mb-3">
                        <label className="form-label">Category</label>
                        <select 
                          className="form-select"
                          value={newPost.category}
                          onChange={(e) => setNewPost({...newPost, category: e.target.value})}
                          required
                        >
                          <option value="">Select category</option>
                          {categories.slice(1).map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>
                      <div className="mb-3">
                        <label className="form-label">Title</label>
                        <input 
                          type="text"
                          className="form-control"
                          value={newPost.title}
                          onChange={(e) => setNewPost({...newPost, title: e.target.value})}
                          placeholder="Give your post a descriptive title"
                          required
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label">Content</label>
                        <textarea 
                          className="form-control"
                          rows="4"
                          value={newPost.content}
                          onChange={(e) => setNewPost({...newPost, content: e.target.value})}
                          placeholder="Share your experience, tips, or questions..."
                          required
                        ></textarea>
                      </div>
                      <div className="mb-3">
                        <label className="form-label">Tags (comma-separated)</label>
                        <input 
                          type="text"
                          className="form-control"
                          value={newPost.tags}
                          onChange={(e) => setNewPost({...newPost, tags: e.target.value})}
                          placeholder="e.g. period-pain, natural-remedies, ginger"
                        />
                        <small className="text-muted">Optional: Add tags to help others find your post</small>
                      </div>
                      <div className="mb-3">
                        <div className="form-check">
                          <input 
                            className="form-check-input"
                            type="checkbox"
                            checked={newPost.isAnonymous}
                            onChange={(e) => setNewPost({...newPost, isAnonymous: e.target.checked})}
                          />
                          <label className="form-check-label">
                            Post anonymously
                          </label>
                        </div>
                      </div>
                      <div className="d-flex gap-2">
                        <button type="submit" className="btn btn-primary">
                          <i className="fas fa-paper-plane me-2"></i>
                          Share Post
                        </button>
                        <button 
                          type="button" 
                          className="btn btn-outline-secondary"
                          onClick={() => setShowNewPostForm(false)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Posts */}
              <div className="posts-container">
                {filteredPosts.map(post => (
                  <div key={post.id} className="card mb-4 post-card">
                    <div className="card-body">
                      {/* Post Header */}
                      <div className="d-flex align-items-center mb-3">
                        <div className="avatar-circle me-3">
                          {getAvatar(post.author_name || post.author)}
                        </div>
                        <div className="flex-grow-1">
                          <div className="d-flex align-items-center">
                            <h6 className="mb-0 me-2">{post.author_name || post.author}</h6>
                            <span className={`badge bg-${getCategoryColor(post.category)}`}>
                              {post.category}
                            </span>
                          </div>
                          <small className="text-muted">{formatTime(post.created_at || post.time)}</small>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <div className="position-relative">
                            <button 
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => toggleDropdown(post.id)}
                            >
                              <i className="fas fa-ellipsis-h"></i>
                            </button>
                            {openDropdown === post.id && (
                              <div className="dropdown-menu show position-absolute" style={{right: 0, top: '100%', zIndex: 1000}}>
                                <button 
                                  className="dropdown-item" 
                                  onClick={() => handleReport(post.id)}
                                >
                                  <i className="fas fa-flag me-2"></i>Report
                                </button>
                                <button 
                                  className={`dropdown-item ${Number(post.user_id) === Number(user?.id) ? 'text-danger' : 'text-muted'}`}
                                  onClick={() => Number(post.user_id) === Number(user?.id) ? handleDelete(post.id) : null}
                                  style={{ cursor: Number(post.user_id) === Number(user?.id) ? 'pointer' : 'not-allowed' }}
                                  disabled={Number(post.user_id) !== Number(user?.id)}
                                >
                                  <i className="fas fa-trash me-2"></i>Delete
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Post Content */}
                      <h5 className="post-title">{post.title}</h5>
                      <p className="post-content">{post.content}</p>

                      {/* Post Tags */}
                      {post.tags && post.tags.length > 0 && (
                        <div className="mb-3">
                          {(post.tags || []).map(tag => (
                            <span key={tag} className="badge bg-light text-dark me-2">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Post Actions */}
                      <div className="d-flex align-items-center justify-content-between">
                        <div className="d-flex gap-3">
                          <button 
                            className={`btn btn-sm ${likedPosts.has(post.id) ? 'btn-primary' : 'btn-outline-primary'}`}
                            onClick={() => handleLike(post.id)}
                          >
                            <i className={`fas fa-heart me-1 ${likedPosts.has(post.id) ? 'text-white' : ''}`}></i>
                            {post.likes_count || 0}
                          </button>
                          <button 
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handleComment(post.id)}
                          >
                            <i className="fas fa-comment me-1"></i>
                            {post.comments_count || 0}
                          </button>
                          <button 
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handleShare(post.id)}
                          >
                            <i className="fas fa-share me-1"></i>
                            Share
                          </button>
                        </div>
                        <button className="btn btn-sm btn-outline-secondary">
                          <i className="fas fa-bookmark"></i>
                        </button>
                      </div>

                      {/* Comments Section */}
                      {showComments[post.id] && (
                        <div className="mt-3 pt-3 border-top">
                          <h6 className="mb-3">Comments</h6>
                          <div className="mb-3">
                            <div className="d-flex mb-2">
                              <div className="avatar-circle me-2" style={{width: '32px', height: '32px', fontSize: '0.8rem'}}>
                                U
                              </div>
                              <div className="flex-grow-1">
                                <textarea 
                                  className="form-control form-control-sm" 
                                  rows="2" 
                                  placeholder="Write a comment..."
                                  value={commentText[post.id] || ''}
                                  onChange={(e) => setCommentText(prev => ({
                                    ...prev,
                                    [post.id]: e.target.value
                                  }))}
                                ></textarea>
                              </div>
                            </div>
                            <div className="text-end">
                              <button 
                                className="btn btn-sm btn-primary"
                                onClick={() => handlePostComment(post.id)}
                                disabled={!commentText[post.id]?.trim()}
                              >
                                <i className="fas fa-paper-plane me-1"></i>
                                Comment
                              </button>
                            </div>
                          </div>
                          <div className="comments-list">
                            {postComments[post.id]?.length > 0 ? (
                              postComments[post.id].map(comment => (
                                <div key={comment.id} className="d-flex mb-2">
                                  <div className="avatar-circle me-2" style={{width: '32px', height: '32px', fontSize: '0.8rem'}}>
                                    {getAvatar(comment.author_name)}
                                  </div>
                                  <div className="flex-grow-1">
                                    <div className="bg-light p-2 rounded">
                                      <small className="fw-bold">{comment.author_name}</small>
                                      <p className="mb-0 small">{comment.content}</p>
                                    </div>
                                    <small className="text-muted">{formatTime(comment.created_at)}</small>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p className="text-muted text-center small">No comments yet. Be the first to comment!</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {filteredPosts.length === 0 && (
                <div className="text-center py-5">
                  <i className="fas fa-comments fa-3x text-muted mb-3"></i>
                  <h4>No posts in this category yet</h4>
                  <p className="text-muted">Be the first to share something!</p>
                  <button 
                    className="btn btn-primary"
                    onClick={() => setShowNewPostForm(true)}
                  >
                    Create First Post
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default Community
