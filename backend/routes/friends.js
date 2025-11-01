import express from 'express';
import prisma from '../db/prisma.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/v1/friends
 * Получить список друзей текущего пользователя
 */
router.get('/v1/friends', authenticateToken, async (req, res) => {
  try {
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { user1Id: req.user.userId, status: 'accepted' },
          { user2Id: req.user.userId, status: 'accepted' }
        ]
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
            avatar: true,
            status: true,
            lastSeen: true
          }
        },
        user2: {
          select: {
            id: true,
            username: true,
            avatar: true,
            status: true,
            lastSeen: true
          }
        }
      }
    });

    // Преобразуем в список пользователей
    const friends = friendships.map(friendship => {
      const friend = friendship.user1Id === req.user.userId ? friendship.user2 : friendship.user1;
      return {
        ...friend,
        friendshipId: friendship.id,
        addedAt: friendship.createdAt
      };
    });

    res.json({ success: true, friends });
  } catch (error) {
    console.error('Error fetching friends:', error);
    res.status(500).json({ error: 'Failed to fetch friends', message: error.message });
  }
});

/**
 * POST /api/v1/friends/request
 * Отправить запрос в друзья
 */
router.post('/v1/friends/request', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    if (userId === req.user.userId) {
      return res.status(400).json({ error: 'Cannot send friend request to yourself' });
    }

    // Проверяем существование пользователя
    const targetUser = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Проверяем, существует ли уже запрос или дружба
    const existingFriendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          { user1Id: req.user.userId, user2Id: userId },
          { user1Id: userId, user2Id: req.user.userId }
        ]
      }
    });

    if (existingFriendship) {
      if (existingFriendship.status === 'accepted') {
        return res.status(400).json({ error: 'Already friends' });
      }
      if (existingFriendship.status === 'pending') {
        return res.status(400).json({ error: 'Friend request already sent' });
      }
    }

    // Создаем запрос в друзья (всегда user1 < user2 для консистентности)
    const [user1Id, user2Id] = [req.user.userId, userId].sort();

    const friendship = await prisma.friendship.create({
      data: {
        user1Id,
        user2Id,
        status: 'pending'
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        },
        user2: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        }
      }
    });

    res.json({ success: true, friendship });
  } catch (error) {
    console.error('Error sending friend request:', error);
    res.status(500).json({ error: 'Failed to send friend request', message: error.message });
  }
});

/**
 * POST /api/v1/friends/accept
 * Принять запрос в друзья
 */
router.post('/v1/friends/accept', authenticateToken, async (req, res) => {
  try {
    const { friendshipId } = req.body;

    if (!friendshipId) {
      return res.status(400).json({ error: 'friendshipId is required' });
    }

    const friendship = await prisma.friendship.findUnique({
      where: { id: friendshipId },
      include: {
        user1: true,
        user2: true
      }
    });

    if (!friendship) {
      return res.status(404).json({ error: 'Friend request not found' });
    }

    // Проверяем, что текущий пользователь является получателем запроса
    if (friendship.user2Id !== req.user.userId) {
      return res.status(403).json({ error: 'Not authorized to accept this request' });
    }

    if (friendship.status !== 'pending') {
      return res.status(400).json({ error: 'Friend request already processed' });
    }

    const updatedFriendship = await prisma.friendship.update({
      where: { id: friendshipId },
      data: { status: 'accepted' },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
            avatar: true,
            status: true
          }
        },
        user2: {
          select: {
            id: true,
            username: true,
            avatar: true,
            status: true
          }
        }
      }
    });

    res.json({ success: true, friendship: updatedFriendship });
  } catch (error) {
    console.error('Error accepting friend request:', error);
    res.status(500).json({ error: 'Failed to accept friend request', message: error.message });
  }
});

/**
 * GET /api/v1/friends/requests
 * Получить входящие запросы в друзья
 */
router.get('/v1/friends/requests', authenticateToken, async (req, res) => {
  try {
    const requests = await prisma.friendship.findMany({
      where: {
        user2Id: req.user.userId,
        status: 'pending'
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
            avatar: true,
            bio: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({ success: true, requests });
  } catch (error) {
    console.error('Error fetching friend requests:', error);
    res.status(500).json({ error: 'Failed to fetch friend requests', message: error.message });
  }
});

/**
 * DELETE /api/v1/friends/:friendshipId
 * Удалить друга или отклонить запрос
 */
router.delete('/v1/friends/:friendshipId', authenticateToken, async (req, res) => {
  try {
    const friendship = await prisma.friendship.findUnique({
      where: { id: req.params.friendshipId }
    });

    if (!friendship) {
      return res.status(404).json({ error: 'Friendship not found' });
    }

    // Проверяем, что текущий пользователь участвует в дружбе
    if (friendship.user1Id !== req.user.userId && friendship.user2Id !== req.user.userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await prisma.friendship.delete({
      where: { id: req.params.friendshipId }
    });

    res.json({ success: true, message: 'Friendship removed' });
  } catch (error) {
    console.error('Error removing friendship:', error);
    res.status(500).json({ error: 'Failed to remove friendship', message: error.message });
  }
});

/**
 * GET /api/v1/users/search?q=...
 * Поиск пользователей
 */
router.get('/v1/users/search', authenticateToken, async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.length < 2) {
      return res.json({ success: true, users: [] });
    }

    const users = await prisma.user.findMany({
      where: {
        username: {
          contains: q,
          mode: 'insensitive'
        },
        NOT: {
          id: req.user.userId
        }
      },
      select: {
        id: true,
        username: true,
        avatar: true,
        bio: true,
        status: true
      },
      take: 20
    });

    res.json({ success: true, users });
  } catch (error) {
    console.error('Error searching users:', error);
    res.status(500).json({ error: 'Failed to search users', message: error.message });
  }
});

export default router;

