import { useState, useEffect } from 'react'

// Add micro-interaction styles
const styles = `
  .post-card {
    transition: all 0.3s ease;
  }
  
  .post-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 8px 25px rgba(0,0,0,0.15);
  }
  
  .delete-btn {
    transition: all 0.3s ease;
  }
  
  .delete-btn:hover {
    transform: scale(1.1) rotate(5deg);
  }
  
  .category-badge {
    transition: all 0.3s ease;
  }
  
  .category-badge:hover {
    transform: scale(1.1);
  }
`

const CommunityManagement = () => {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [deletingPost, setDeletingPost] = useState(null)
  const [expandedPost, setExpandedPost] = useState(null)

  const API_URL = 'http://localhost:8080'

  const fetchPosts = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('adminToken')

      const params = new URLSearchParams({
        page: currentPage,
        limit: 10,
        search: searchTerm,
        category: categoryFilter
      })

      const response = await fetch(`${API_URL}/api/admin/community/posts?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setPosts(data.posts)
        setTotalPages(data.totalPages)
      } else {
        alert('Failed to fetch posts')
      }
    } catch (error) {
      console.error('Error fetching posts:', error)
      alert('Failed to fetch posts')
    } finally {
      setLoading(false)
    }
  }

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput)
      setCurrentPage(1)
    }, 500)

    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    fetchPosts()
  }, [currentPage, categoryFilter, searchTerm])

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return
    }

    try {
      setDeletingPost(postId)
      const token = localStorage.getItem('adminToken')

      const response = await fetch(`${API_URL}/api/admin/community/posts/${postId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        alert('Post deleted successfully!')
        fetchPosts()
      } else {
        alert('Failed to delete post')
      }
    } catch (error) {
      console.error('Error deleting post:', error)
      alert('Failed to delete post')
    } finally {
      setDeletingPost(null)
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getCategoryBadgeClass = (category) => {
    const categoryClasses = {
      'General Discussion': 'bg-primary',
      'Mental Health': 'bg-info',
      'Physical Health': 'bg-success',
      'Nutrition': 'bg-warning text-dark',
      'Pregnancy': 'bg-danger',
      'Parenting': 'bg-secondary'
    }
    return categoryClasses[category] || 'bg-secondary'
  }

  const renderPagination = () => {
    const pages = []
    const maxVisiblePages = 5
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2))
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1)

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1)
    }

    if (startPage > 1) {
      pages.push(
        <button
          key={1}
          onClick={() => setCurrentPage(1)}
          className="btn btn-sm btn-outline-secondary mx-1"
        >
          1
        </button>
      )
      if (startPage > 2) {
        pages.push(<span key="ellipsis1" className="mx-1">...</span>)
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => setCurrentPage(i)}
          className={`btn btn-sm mx-1 ${
            currentPage === i ? 'btn-primary' : 'btn-outline-secondary'
          }`}
          style={currentPage === i ? { backgroundColor: '#e91e63', borderColor: '#e91e63' } : {}}
        >
          {i}
        </button>
      )
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        pages.push(<span key="ellipsis2" className="mx-1">...</span>)
      }
      pages.push(
        <button
          key={totalPages}
          onClick={() => setCurrentPage(totalPages)}
          className="btn btn-sm btn-outline-secondary mx-1"
        >
          {totalPages}
        </button>
      )
    }

    return pages
  }

  if (loading && posts.length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="text-center">
          <div className="spinner-border" style={{ color: '#e91e63' }} role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3 text-muted">Loading community posts...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4">
      <style>{styles}</style>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 style={{ color: '#e91e63', fontWeight: '600' }}>Community Management</h2>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="card-body">
          <div className="row g-3">
            {/* Search */}
            <div className="col-md-8">
              <div className="input-group">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search by title, content, or author..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <button 
                  className="btn text-white" 
                  type="button"
                  style={{ backgroundColor: '#e91e63', borderColor: '#e91e63' }}
                >
                  <i className="fas fa-search me-2"></i>
                  Search
                </button>
              </div>
            </div>

            {/* Category Filter */}
            <div className="col-md-4">
              <select
                className="form-select"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="">All Categories</option>
                <option value="General Discussion">General Discussion</option>
                <option value="Mental Health">Mental Health</option>
                <option value="Physical Health">Physical Health</option>
                <option value="Nutrition">Nutrition</option>
                <option value="Pregnancy">Pregnancy</option>
                <option value="Parenting">Parenting</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Posts List */}
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border" style={{ color: '#e91e63' }} role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="fas fa-comments fa-3x mb-3"></i>
              <p>No posts found</p>
            </div>
          ) : (
            <>
              <div className="list-group list-group-flush">
                {posts.map((post) => (
                  <div key={post.id} className="list-group-item border-bottom py-3">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div className="flex-grow-1">
                        <div className="d-flex align-items-center mb-2">
                          <h5 className="mb-0 me-2" style={{ color: '#2d3748', fontWeight: '600' }}>
                            {post.title}
                          </h5>
                          <span className={`badge ${getCategoryBadgeClass(post.category)} me-2`}>
                            {post.category}
                          </span>
                          {post.is_anonymous && (
                            <span className="badge bg-secondary">
                              <i className="fas fa-user-secret me-1"></i>
                              Anonymous
                            </span>
                          )}
                        </div>
                        
                        <div className="text-muted small mb-2">
                          <i className="fas fa-user me-1"></i>
                          <strong>{post.is_anonymous ? 'Anonymous User' : post.author_name}</strong>
                          {!post.is_anonymous && (
                            <span className="ms-2">({post.author_email})</span>
                          )}
                          <span className="ms-3">
                            <i className="fas fa-calendar me-1"></i>
                            {formatDate(post.created_at)}
                          </span>
                        </div>

                        <div className="mb-2">
                          <p className="mb-0" style={{ 
                            color: '#4a5568',
                            maxHeight: expandedPost === post.id ? 'none' : '60px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {post.content}
                          </p>
                          {post.content.length > 200 && (
                            <button
                              className="btn btn-link btn-sm p-0 text-decoration-none"
                              onClick={() => setExpandedPost(expandedPost === post.id ? null : post.id)}
                              style={{ color: '#e91e63' }}
                            >
                              {expandedPost === post.id ? 'Show less' : 'Read more'}
                            </button>
                          )}
                        </div>

                        <div className="d-flex gap-3 text-muted small">
                          <span>
                            <i className="fas fa-heart me-1" style={{ color: '#e91e63' }}></i>
                            {post.likes_count} likes
                          </span>
                          <span>
                            <i className="fas fa-comment me-1" style={{ color: '#3182ce' }}></i>
                            {post.comments_count} comments
                          </span>
                        </div>
                      </div>

                      <div>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDeletePost(post.id)}
                          disabled={deletingPost === post.id}
                        >
                          {deletingPost === post.id ? (
                            <span className="spinner-border spinner-border-sm" role="status"></span>
                          ) : (
                            <>
                              <i className="fas fa-trash me-1"></i>
                              Delete
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="d-flex justify-content-between align-items-center mt-4">
                  <div className="text-muted">
                    Page {currentPage} of {totalPages}
                  </div>
                  <div className="d-flex align-items-center">
                    <button
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                    >
                      <i className="fas fa-chevron-left"></i> Previous
                    </button>
                    
                    <div className="mx-2">
                      {renderPagination()}
                    </div>
                    
                    <button
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Next <i className="fas fa-chevron-right"></i>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default CommunityManagement
