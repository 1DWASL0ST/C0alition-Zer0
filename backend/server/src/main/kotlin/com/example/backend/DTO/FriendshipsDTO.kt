package com.example.backend.DTO

import kotlinx.serialization.Serializable

@Serializable
data class FriendRequestDto(
    val addresseeId: Int
)

@Serializable
data class FriendDto(
    val id: Int,
    val username: String,
    val email: String
)

@Serializable
data class FriendRequestItemDto(
    val requestId: Int,
    val user: FriendDto,
    val createdAt: String
)

@Serializable
data class SearchUserDto(
    val id: Int,
    val username: String,
    val email: String,
    val relation: String

)@Serializable
data class RespondRequest(
    val requestId: Int,
    val accept: Boolean
)