const express = require('express');
const router = express.Router();
const Community = require('../models/Community');
const { verifyToken } = require('../middleware/auth');

// Get all posts (public)
router.get('/posts', async (req, res) => {
  try {
    const posts = await Community.getAllPosts();
    res.json(posts);
  } catch (error) {
    console.error('Error fetching posts:', error);
    res.status(500).json({ message: 'Error fetching posts' });
  }
});

// Create a new post (protected)
router.post('/posts', verifyToken, async (req, res) => {
  try {
    console.log('📝 Creating new post...');
    console.log('Request body:', req.body);
    console.log('User ID:', req.user.userId);
    
    const { title, content, category, is_anonymous, tags } = req.body;
    const userId = req.user.userId;

    if (!title || !content || !category) {
      console.log('❌ Missing required fields');
      return res.status(400).json({ message: 'Title, content, and category are required' });
    }

    console.log('✅ Validation passed, calling Community.createPost...');
    const post = await Community.createPost({
      userId,
      title,
      content,
      category,
      isAnonymous: is_anonymous || false,
      tags: tags || []
    });

    console.log('✅ Post created successfully:', post.id);
    res.status(201).json(post);
  } catch (error) {
    console.error('❌ Error creating post:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Error creating post', error: error.message });
  }
});

// Toggle like on a post (protected)
router.post('/posts/:postId/like', verifyToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.userId;

    const result = await Community.toggleLike(postId, userId);
    res.json(result);
  } catch (error) {
    console.error('Error toggling like:', error);
    res.status(500).json({ message: 'Error toggling like' });
  }
});

// Get comments for a post (public)
router.get('/posts/:postId/comments', async (req, res) => {
  try {
    const { postId } = req.params;
    const comments = await Community.getComments(postId);
    res.json(comments);
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ message: 'Error fetching comments' });
  }
});

// Add a comment to a post (protected)
router.post('/posts/:postId/comments', verifyToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;
    const userId = req.user.userId;

    if (!content) {
      return res.status(400).json({ message: 'Comment content is required' });
    }

    const comment = await Community.addComment(postId, userId, content);
    res.status(201).json(comment);
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({ message: 'Error adding comment' });
  }
});

// Delete a post (protected)
router.delete('/posts/:postId', verifyToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.userId;

    await Community.deletePost(postId, userId);
    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Error deleting post:', error);
    if (error.message === 'Post not found or unauthorized') {
      return res.status(403).json({ message: error.message });
    }
    res.status(500).json({ message: 'Error deleting post' });
  }
});

// Get user's liked posts (protected)
router.get('/my-likes', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const likes = await Community.getUserLikes(userId);
    res.json(likes);
  } catch (error) {
    console.error('Error fetching user likes:', error);
    res.status(500).json({ message: 'Error fetching user likes' });
  }
});

module.exports = router;
