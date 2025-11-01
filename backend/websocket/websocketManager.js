import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import prisma from '../db/prisma.js';
import { getJWTSecret } from '../middleware/auth.js';

/**
 * Генерация chatRoomId из двух user ID
 * Сортирует ID и объединяет их для создания уникального идентификатора чата
 */
function generateChatRoomId(userId1, userId2) {
  const sorted = [String(userId1), String(userId2)].sort();
  return `${sorted[0]}_${sorted[1]}`;
}

/**
 * WebSocket Manager - модуль для управления WebSocket соединениями
 * Хранит активные соединения по user ID и обрабатывает сообщения
 */
class WebSocketManager {
  constructor() {
    // Map для хранения активных соединений: userId -> WebSocket
    this.connections = new Map();
    this.wss = null;
  }

  /**
   * Инициализация WebSocket сервера
   * @param {http.Server} server - HTTP сервер
   * @param {string} path - путь для WebSocket соединений
   */
  initialize(server, path = '/ws') {
    this.wss = new WebSocketServer({ server, path });

    this.wss.on('connection', (ws, req) => {
      this.handleConnection(ws, req);
    });

    console.log(`📡 WebSocket server initialized on path: ${path}`);
  }

  /**
   * Обработка нового WebSocket соединения
   * @param {WebSocket} ws - WebSocket соединение
   * @param {http.IncomingMessage} req - HTTP запрос
   */
  handleConnection(ws, req) {
    let userId = null;
    let authenticated = false;

    // Отправка приветственного сообщения
    ws.send(JSON.stringify({
      type: 'connection',
      message: 'Connected to chat server. Please authenticate with token.'
    }));

    // Обработка входящих сообщений
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        // Первое сообщение должно содержать JWT токен для аутентификации
        if (data.type === 'auth' && data.token) {
          try {
            const decoded = jwt.verify(data.token, getJWTSecret());
            userId = decoded.userId;
            authenticated = true;
            this.registerUser(userId, ws);
            ws.send(JSON.stringify({
              type: 'authenticated',
              userId: userId,
              message: 'Authentication successful'
            }));
            return;
          } catch (error) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Invalid token'
            }));
            ws.close();
            return;
          }
        }

        // Проверка аутентификации перед обработкой сообщений
        if (!authenticated) {
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Please authenticate first'
          }));
          return;
        }

        // Обработка обычных сообщений
        if (data.type === 'message' && userId) {
          this.handleMessage(data, userId);
        }
      } catch (error) {
        console.error('Error parsing message:', error);
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Invalid message format'
        }));
      }
    });

    // Обработка отключения
    ws.on('close', () => {
      if (userId) {
        this.unregisterUser(userId);
      }
    });

    // Обработка ошибок
    ws.on('error', (error) => {
      console.error(`WebSocket error for user ${userId}:`, error);
    });
  }

  /**
   * Регистрация пользователя в системе
   * @param {string} userId - ID пользователя
   * @param {WebSocket} ws - WebSocket соединение
   */
  registerUser(userId, ws) {
    // Если пользователь уже подключен, закрываем старое соединение
    if (this.connections.has(userId)) {
      const oldWs = this.connections.get(userId);
      if (oldWs.readyState === 1) {
        oldWs.close();
      }
    }

    this.connections.set(userId, ws);
    console.log(`✅ User registered: ${userId} (Total connections: ${this.connections.size})`);

    // Подтверждение регистрации
    ws.send(JSON.stringify({
      type: 'registered',
      userId,
      message: 'Successfully registered'
    }));
  }

  /**
   * Отмена регистрации пользователя
   * @param {string} userId - ID пользователя
   */
  unregisterUser(userId) {
    if (this.connections.has(userId)) {
      this.connections.delete(userId);
      console.log(`❌ User unregistered: ${userId} (Total connections: ${this.connections.size})`);
    }
  }

  /**
   * Обработка входящих сообщений и пересылка получателю
   * Сохраняет сообщение в БД перед отправкой
   * @param {Object} data - Данные сообщения { senderId, receiverId, text }
   * @param {string} senderUserId - ID отправителя (из соединения)
   */
  async handleMessage(data, senderUserId) {
    const { senderId, receiverId, text } = data;

    // Валидация данных
    if (!receiverId || !text || !text.trim()) {
      console.error('Invalid message data:', data);
      return;
    }

    const finalSenderId = senderId || senderUserId;
    const finalReceiverId = String(receiverId);
    const messageText = text.trim();
    const chatRoomId = generateChatRoomId(finalSenderId, finalReceiverId);

    try {
      // Сохраняем сообщение в БД перед отправкой
      const savedMessage = await prisma.message.create({
        data: {
          senderId: finalSenderId,
          receiverId: finalReceiverId,
          chatRoomId: chatRoomId,
          text: messageText
        }
        // Временно убираем include, так как нет внешних ключей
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

      console.log(`💾 Message saved to DB: ${savedMessage.id}`);

      const message = {
        type: 'message',
        id: savedMessage.id,
        senderId: finalSenderId,
        receiverId: finalReceiverId,
        chatRoomId: chatRoomId,
        text: messageText,
        timestamp: savedMessage.timestamp.toISOString()
      };

      console.log(`📤 Message from ${finalSenderId} to ${finalReceiverId}: ${messageText.substring(0, 50)}`);

      // Отправка сообщения получателю
      this.sendToUser(finalReceiverId, message);

      // Также отправляем подтверждение отправителю
      const senderWs = this.connections.get(String(finalSenderId));
      if (senderWs && senderWs.readyState === 1) {
        senderWs.send(JSON.stringify({
          ...message,
          type: 'message_sent',
          status: 'delivered'
        }));
      }
    } catch (error) {
      console.error('Error saving message to database:', error);
      
      // Отправляем ошибку отправителю
      const senderWs = this.connections.get(String(finalSenderId));
      if (senderWs && senderWs.readyState === 1) {
        senderWs.send(JSON.stringify({
          type: 'error',
          message: 'Failed to save message'
        }));
      }
    }
  }

  /**
   * Отправка сообщения конкретному пользователю
   * @param {string} userId - ID получателя
   * @param {Object} message - Сообщение для отправки
   */
  sendToUser(userId, message) {
    const ws = this.connections.get(userId);
    
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(message));
      console.log(`✅ Message delivered to ${userId}`);
    } else {
      console.log(`⚠️  User ${userId} is not connected`);
    }
  }

  /**
   * Получить количество активных соединений
   * @returns {number}
   */
  getConnectionCount() {
    return this.connections.size;
  }

  /**
   * Получить список всех подключенных пользователей
   * @returns {string[]}
   */
  getConnectedUsers() {
    return Array.from(this.connections.keys());
  }
}

// Экспорт singleton instance
export default new WebSocketManager();

