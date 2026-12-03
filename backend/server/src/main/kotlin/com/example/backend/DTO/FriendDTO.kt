package com.example.backend.DTO

import kotlinx.serialization.Serializable

@Serializable
data class FriendResponse(
    val id: Int,
    val username: String,
    val email: String
) {
}