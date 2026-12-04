package com.example.backend.routes

import com.example.backend.DTO.ChatMessageDTO
import com.example.backend.DTO.SendMessageDTO
import com.example.backend.models.ChatMessagesTable
import com.example.backend.models.UserTable
import com.example.backend.services.JwtService
import io.ktor.server.routing.*
import io.ktor.server.websocket.*
import io.ktor.websocket.*
import io.lettuce.core.RedisClient
import io.lettuce.core.pubsub.RedisPubSubAdapter
import kotlinx.coroutines.channels.consumeEach
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json
import org.jetbrains.exposed.sql.and
import org.jetbrains.exposed.sql.insert
import org.jetbrains.exposed.sql.or
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.transaction
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

fun Route.chatRoutes(
    jwtService: JwtService,
    redisClient: RedisClient,
    redisPubConnection: io.lettuce.core.api.StatefulRedisConnection<String, String>
) {
    webSocket("/chat") {
        // 1. Получаем и проверяем токен
        val token = call.request.queryParameters["token"]
        if (token.isNullOrBlank()) {
            close(CloseReason(CloseReason.Codes.VIOLATED_POLICY, "No token"))
            return@webSocket
        }

        val userIdStr = jwtService.verifyAccessToken(token)
        val userId = userIdStr?.toIntOrNull() ?: run {
            close(CloseReason(CloseReason.Codes.VIOLATED_POLICY, "Invalid token"))
            return@webSocket
        }

        // 2. Получаем friendId (с кем общаемся). Для ЛС он ОБЯЗАТЕЛЕН.
        val friendId = call.request.queryParameters["friendId"]?.toIntOrNull()
        if (friendId == null) {
            close(CloseReason(CloseReason.Codes.VIOLATED_POLICY, "Friend ID is required for private chat"))
            return@webSocket
        }

        // 3. Получаем ник отправителя
        val userRow = transaction {
            UserTable.selectAll().where { UserTable.id eq userId }.singleOrNull()
        }
        val username = userRow?.get(UserTable.username) ?: "Unknown"

        // 4. Отправляем историю ЛС между двумя пользователями
        val history = transaction {
            ChatMessagesTable.selectAll()
                .where {
                    ((ChatMessagesTable.senderId eq userId) and (ChatMessagesTable.receiverId eq friendId)) or
                            ((ChatMessagesTable.senderId eq friendId) and (ChatMessagesTable.receiverId eq userId))
                }
                .orderBy(ChatMessagesTable.id, org.jetbrains.exposed.sql.SortOrder.DESC)
                .limit(50)
                .map {
                    ChatMessageDTO(
                        id = it[ChatMessagesTable.id],
                        senderId = it[ChatMessagesTable.senderId],
                        receiverId = it[ChatMessagesTable.receiverId],
                        text = it[ChatMessagesTable.text],
                        createdAt = it[ChatMessagesTable.createdAt].format(DateTimeFormatter.ISO_LOCAL_DATE_TIME)
                    )
                }
                .reversed()
        }

        history.forEach { msg ->
            send(Frame.Text(Json.encodeToString(msg)))
        }

        // 5. Подписываемся на Redis (только на свой личный канал)
        val pubSubConnection = redisClient.connectPubSub()
        val listener = object : RedisPubSubAdapter<String, String>() {
            override fun message(channel: String, message: String) {
                launch { send(Frame.Text(message)) }
            }
        }
        pubSubConnection.addListener(listener)
        pubSubConnection.async().subscribe("chat:user:$userId")

        // 6. Обрабатываем входящие сообщения
        try {
            incoming.consumeEach { frame ->
                if (frame is Frame.Text) {
                    val rawText = frame.readText()
                    if (rawText.isBlank()) return@consumeEach

                    val sendDto = try {
                        Json.decodeFromString<SendMessageDTO>(rawText)
                    } catch (e: Exception) {
                        SendMessageDTO(text = rawText)
                    }

                    // Сохраняем в БД
                    val now = LocalDateTime.now()
                    val insertedId = transaction {
                        ChatMessagesTable.insert {
                            it[senderId] = userId
                            it[receiverId] = friendId // Жестко привязываем к другу
                            it[text] = sendDto.text
                            it[createdAt] = now
                        } get ChatMessagesTable.id
                    }

                    val messageDto = ChatMessageDTO(
                        id = insertedId,
                        senderId = userId,
                        receiverId = friendId,
                        text = sendDto.text,
                        createdAt = now.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME)
                    )
                    val jsonMessage = Json.encodeToString(messageDto)

                    // 7. Публикуем сообщение в канал ДРУГА и в СВОЙ канал
                    // (чтобы отправитель тоже увидел своё сообщение, если у него открыто два устройства)
                    redisPubConnection.async().publish("chat:user:$friendId", jsonMessage)
                    redisPubConnection.async().publish("chat:user:$userId", jsonMessage)
                }
            }
        } finally {
            // Отписываемся
            pubSubConnection.async().unsubscribe("chat:user:$userId")
            pubSubConnection.close()
        }
    }
}