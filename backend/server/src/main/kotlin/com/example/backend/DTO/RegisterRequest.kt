package com.example.backend.DTO

import kotlinx.serialization.Serializable

@Serializable
data class RegisterRequest(val email: String,val username: String,val password: String)

