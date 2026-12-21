package com.example.backend.DTO

import kotlinx.serialization.Serializable

@Serializable
data class LoginRequest(val username: String,val password: String)

