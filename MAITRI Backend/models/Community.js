const { pool } = require('../config/database');

const Community = {
  // Get all posts with author information and counts
  getAllPosts: async () => {
    const query = `
      SELECT 
        cp.*,
        u.full_name as author_name,
        (SELECT COUNT(*) FROM community_likes WHERE post_id = cp.id) as likes_count,
        (SELECT COUNT(*) FROM community_comments WHERE post_id = cp.id) as comments_count
      FROM community_posts cp
      LEFT JOIN users u ON cp.user_id = u.id
      ORDER BY cp.created_at DESC
    `;
    
    const result = await pool.query(query);
    return result.rows;
  },

  // Create a new post
  createPost: async ({ userId, title, content, category, isAnonymous, tags }) => {
    const query = `
      INSERT INTO community_posts (user_id, title, content, category, is_anonymous, tags)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    
    const values = [
      userId,
      title,
      content,
      category,
      isAnonymous,
      JSON.stringify(tags)
    ];
    
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // Toggle like on a post
  toggleLike: async (postId, userId) => {
    // Check if user already liked the post
    const checkQuery = `
      SELECT * FROM community_likes 
      WHERE post_id = $1 AND user_id = $2
    `;
    const checkResult = await pool.query(checkQuery, [postId, userId]);
    
    if (checkResult.rows.length > 0) {
      // Unlike - delete the like
      await pool.query(
        'DELETE FROM community_likes WHERE post_id = $1 AND user_id = $2',
        [postId, userId]
      );
      
      // Get updated count
      const countResult = await pool.query(
        'SELECT COUNT(*) as count FROM community_likes WHERE post_id = $1',
        [postId]
      );
      
      return {
        action: 'unliked',
        likes: parseInt(countResult.rows[0].count)
      };
    } else {
      // Like - insert new like
      await pool.query(
        'INSERT INTO community_likes (post_id, user_id) VALUES ($1, $2)',
        [postId, userId]
      );
      
      // Get updated count
      const countResult = await pool.query(
        'SELECT COUNT(*) as count FROM community_likes WHERE post_id = $1',
        [postId]
      );
      
      return {
        action: 'liked',
        likes: parseInt(countResult.rows[0].count)
      };
    }
  },

  // Get comments for a post
  getComments: async (postId) => {
    const query = `
      SELECT 
        cc.*,
        u.full_name as author_name
      FROM community_comments cc
      LEFT JOIN users u ON cc.user_id = u.id
      WHERE cc.post_id = $1
      ORDER BY cc.created_at ASC
    `;
    
    const result = await pool.query(query, [postId]);
    return result.rows;
  },

  // Add a comment to a post
  addComment: async (postId, userId, content) => {
    const query = `
      INSERT INTO community_comments (post_id, user_id, content)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    
    const result = await pool.query(query, [postId, userId, content]);
    return result.rows[0];
  },

  // Delete a post (only if user owns it)
  deletePost: async (postId, userId) => {
    // First check if the post exists and belongs to the user
    const checkQuery = `
      SELECT * FROM community_posts 
      WHERE id = $1 AND user_id = $2
    `;
    const checkResult = await pool.query(checkQuery, [postId, userId]);
    
    if (checkResult.rows.length === 0) {
      throw new Error('Post not found or unauthorized');
    }
    
    // Delete the post (CASCADE will delete related likes and comments)
    const deleteQuery = 'DELETE FROM community_posts WHERE id = $1';
    await pool.query(deleteQuery, [postId]);
    
    return { message: 'Post deleted successfully' };
  },

  // Get all posts liked by a user
  getUserLikes: async (userId) => {
    const query = `
      SELECT post_id 
      FROM community_likes 
      WHERE user_id = $1
    `;
    
    const result = await pool.query(query, [userId]);
    return result.rows;
  }
};

module.exports = Community;
