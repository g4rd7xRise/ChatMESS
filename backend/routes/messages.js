import express from 'express';
import prisma from '../db/prisma.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/v1/messages?chatId=...
 * Получить последние 100 сообщений для указанного чата
 */
router.get('/v1/messages', authenticateToken, async (req, res) => {
  try {
    const { chatId } = req.query;

    if (!chatId) {
      return res.status(400).json({
        error: 'chatId parameter is required'
      });
    }

    // Получаем последние 100 сообщений для указанного чата
    const messages = await prisma.message.findMany({
      where: {
        chatRoomId: String(chatId)
      },
      orderBy: {
        timestamp: 'asc'
      },
      take: 100
      // Временно убираем include для sender/receiver, так как нет внешних ключей
      // В продакшене можно использовать:
      // include: {
      //   sender: {
      //     select: {
      //       id: true,
      //       username: true
      //     }
      //   },
      //   receiver: {
      //     select: {
      //       id: true,
      //       username: true
      //     }
      //   }
      // }
    });

    // Преобразуем в формат для фронтенда
    const formattedMessages = messages.map(msg => ({
      id: msg.id,
      senderId: msg.senderId,
      receiverId: msg.receiverId,
      text: msg.text,
      timestamp: msg.timestamp.toISOString(),
      chatRoomId: msg.chatRoomId
      // Временно без senderName/receiverName, так как нет внешних ключей
      // В продакшене можно добавить:
      // senderName: msg.sender?.username || msg.senderId,
      // receiverName: msg.receiver?.username || msg.receiverId
    }));

    res.json({
      success: true,
      messages: formattedMessages,
      count: formattedMessages.length
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({
      error: 'Failed to fetch messages',
      message: error.message
    });
  }
});

export default router;

