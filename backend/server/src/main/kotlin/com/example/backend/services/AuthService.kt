package com.example.backend.services

import com.example.backend.DTO.*
import com.example.backend.repositories.UserRepository
import io.ktor.http.HttpStatusCode
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.mindrot.jbcrypt.BCrypt

class AuthService(private val repository: UserRepository,private val jwt: JwtService) {
    suspend fun register(request: RegisterRequest): UserResponse = withContext(Dispatchers.IO) {
        require(request.username.length in 1..50 && request.username.isNotBlank() && request.email.length in 3..255 && '@' in request.email) { "Некорректные данные пользователя" }
        require(request.password.length>=6 && request.password.toByteArray(Charsets.UTF_8).size<=72) { "Пароль: минимум 6 символов, максимум 72 байта UTF-8" }
        val id=repository.create(request.email,request.username,BCrypt.hashpw(request.password,BCrypt.gensalt()))
        UserResponse(id,request.email,request.username,"USER")
    }
    suspend fun login(request: LoginRequest): UserResponse = withContext(Dispatchers.IO) {
        val user=repository.find(request.username)
        if(user==null || !BCrypt.checkpw(request.password,user.passwordHash))throw ApiException(HttpStatusCode.Unauthorized,"Неверный логин или пароль")
        UserResponse(user.id!!,user.email!!,user.username!!,user.role!!,jwt.generateToken(user.id.toString(),user.username))
    }
}
