package com.example.backend.DTO

import kotlinx.serialization.Serializable

@Serializable
data class ChatMessageDTO(
    val id: Int? = null,
    val senderId: Int,
    val receiverId: Int? = null, // null = общий чат
    val text: String,
    val createdAt: String // Будем передавать строкой ISO-8601
)

// Для приема сообщений от клиента
@Serializable
data class SendMessageDTO(
    val receiverId: Int? = null, // Если null — сообщение в общий чат
    val text: String
)