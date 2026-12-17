package com.example.backend.routes

import com.example.backend.DTO.ChatMessageDTO
import com.example.backend.DTO.SendMessageDTO
import com.example.backend.models.ChatMessagesTable
import com.example.backend.models.UserTable
import com.example.backend.services.JwtService
import com.example.backend.services.RedisEvents
import io.ktor.server.routing.*
import io.ktor.server.websocket.*
import io.ktor.websocket.*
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
    redisEvents: RedisEvents
) {
    webSocket("/chat") {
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

        val friendId = call.request.queryParameters["friendId"]?.toIntOrNull()
        if (friendId == null) {
            close(CloseReason(CloseReason.Codes.VIOLATED_POLICY, "Friend ID is required for private chat"))
            return@webSocket
        }

        val userRow = transaction {
            UserTable.selectAll().where { UserTable.id eq userId }.singleOrNull()
        }
        val username = userRow?.get(UserTable.username) ?: "Unknown"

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

        val unsubscribe = redisEvents.subscribeFriends(userId, this) { message ->
            send(Frame.Text(message))
        }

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

                    val now = LocalDateTime.now()
                    val insertedId = transaction {
                        ChatMessagesTable.insert {
                            it[senderId] = userId
                            it[receiverId] = friendId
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

                    redisEvents.publishChat(friendId, jsonMessage)
                    redisEvents.publishChat(userId, jsonMessage)
                }
            }
        } finally {
            unsubscribe()
        }
    }
}