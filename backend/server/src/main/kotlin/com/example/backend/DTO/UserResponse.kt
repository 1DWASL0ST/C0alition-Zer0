package com.example.backend.DTO

import kotlinx.serialization.Serializable

@Serializable
data class UserResponse(val id: Int,val email: String,val username: String,val role: String,val token: String?=null)
