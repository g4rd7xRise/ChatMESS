import express from 'express';
import prisma from '../db/prisma.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/v1/groups
 * Получить список групп пользователя
 */
router.get('/v1/groups', authenticateToken, async (req, res) => {
  try {
    const groups = await prisma.chatGroup.findMany({
      where: {
        members: {
          some: {
            userId: req.user.userId
          }
        }
      },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                avatar: true,
                status: true
              }
            }
          }
        },
        _count: {
          select: {
            members: true,
            messages: true
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    res.json({ success: true, groups });
  } catch (error) {
    console.error('Error fetching groups:', error);
    res.status(500).json({ error: 'Failed to fetch groups', message: error.message });
  }
});

/**
 * POST /api/v1/groups
 * Создать новую группу
 */
router.post('/v1/groups', authenticateToken, async (req, res) => {
  try {
    const { name, description, avatar, memberIds } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Group name is required' });
    }

    // Создаем группу с текущим пользователем как создателем
    const group = await prisma.chatGroup.create({
      data: {
        name,
        description,
        avatar,
        creatorId: req.user.userId,
        members: {
          create: [
            {
              userId: req.user.userId,
              role: 'admin'
            },
            ...(memberIds || []).map(userId => ({
              userId,
              role: 'member'
            }))
          ]
        }
      },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                avatar: true
              }
            }
          }
        }
      }
    });

    res.status(201).json({ success: true, group });
  } catch (error) {
    console.error('Error creating group:', error);
    res.status(500).json({ error: 'Failed to create group', message: error.message });
  }
});

/**
 * GET /api/v1/groups/:groupId
 * Получить информацию о группе
 */
router.get('/v1/groups/:groupId', authenticateToken, async (req, res) => {
  try {
    const group = await prisma.chatGroup.findUnique({
      where: { id: req.params.groupId },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                avatar: true,
                status: true
              }
            }
          }
        }
      }
    });

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Проверяем, является ли пользователь членом группы
    const isMember = group.members.some(m => m.userId === req.user.userId);
    if (!isMember) {
      return res.status(403).json({ error: 'Not a member of this group' });
    }

    res.json({ success: true, group });
  } catch (error) {
    console.error('Error fetching group:', error);
    res.status(500).json({ error: 'Failed to fetch group', message: error.message });
  }
});

/**
 * POST /api/v1/groups/:groupId/members
 * Добавить участников в группу
 */
router.post('/v1/groups/:groupId/members', authenticateToken, async (req, res) => {
  try {
    const { userIds } = req.body;

    if (!userIds || !Array.isArray(userIds)) {
      return res.status(400).json({ error: 'userIds array is required' });
    }

    // Проверяем, что пользователь является админом группы
    const group = await prisma.chatGroup.findUnique({
      where: { id: req.params.groupId },
      include: {
        members: true
      }
    });

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const member = group.members.find(m => m.userId === req.user.userId);
    if (!member || member.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can add members' });
    }

    // Добавляем участников
    const newMembers = await Promise.all(
      userIds.map(userId =>
        prisma.groupMember.create({
          data: {
            groupId: req.params.groupId,
            userId,
            role: 'member'
          },
          include: {
            user: {
              select: {
                id: true,
                username: true,
                avatar: true
              }
            }
          }
        })
      )
    );

    res.json({ success: true, members: newMembers });
  } catch (error) {
    console.error('Error adding members:', error);
    res.status(500).json({ error: 'Failed to add members', message: error.message });
  }
});

/**
 * DELETE /api/v1/groups/:groupId/members/:memberId
 * Удалить участника из группы
 */
router.delete('/v1/groups/:groupId/members/:memberId', authenticateToken, async (req, res) => {
  try {
    const group = await prisma.chatGroup.findUnique({
      where: { id: req.params.groupId },
      include: {
        members: true
      }
    });

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Проверяем права (админ или сам участник)
    const requester = group.members.find(m => m.userId === req.user.userId);
    if (!requester) {
      return res.status(403).json({ error: 'Not a member of this group' });
    }

    const targetMember = group.members.find(m => m.userId === req.params.memberId);
    if (!targetMember) {
      return res.status(404).json({ error: 'Member not found' });
    }

    if (requester.role !== 'admin' && requester.userId !== targetMember.userId) {
      return res.status(403).json({ error: 'Not authorized to remove this member' });
    }

    await prisma.groupMember.delete({
      where: { id: targetMember.id }
    });

    res.json({ success: true, message: 'Member removed' });
  } catch (error) {
    console.error('Error removing member:', error);
    res.status(500).json({ error: 'Failed to remove member', message: error.message });
  }
});

export default router;

