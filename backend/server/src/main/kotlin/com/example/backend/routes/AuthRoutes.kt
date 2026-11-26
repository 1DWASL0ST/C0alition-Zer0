package com.example.backend.routes

import com.example.backend.DTO.*
import com.example.backend.models.*
import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import org.jetbrains.exposed.sql.insert
import org.jetbrains.exposed.sql.or
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.transaction
import org.mindrot.jbcrypt.BCrypt
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import com.example.backend.services.JwtService
fun Route.authRoutes(jwtService: JwtService) {

    // 1. РЕГИСТРАЦИЯ
    post("/api/register") {
        val request = call.receive<RegisterRequest>()

        if (request.password.length < 6) {
            return@post call.respondText("Пароль должен быть не менее 6 символов", status = HttpStatusCode.BadRequest)
        }

        try {
            val response = transaction {
                // Проверяем, занят ли логин или email
                val exists = !UserTable.selectAll()
                    .where { (UserTable.username eq request.username) or (UserTable.email eq request.email) }
                    .empty()

                if (exists) {
                    throw Exception("Пользователь с таким username или email уже существует")
                }

                // Хешируем пароль
                val hash = BCrypt.hashpw(request.password, BCrypt.gensalt())

                // Вставляем в базу и получаем сгенерированный ID (начиная с 1000)
                val newId = UserTable.insert {
                    it[email] = request.email
                    it[username] = request.username
                    it[passwordHash] = hash
                    it[role] = "USER"
                } get UserTable.id

                // Возвращаем безопасный ответ
                UserResponse(newId, request.email, request.username, "USER")
            }

            call.respond(HttpStatusCode.Created, response)

        } catch (e: Exception) {
            call.respondText("Ошибка регистрации: ${e.message}", status = HttpStatusCode.Conflict)
        }
    }

    // 2. АВТОРИЗАЦИЯ (Логин)
    post("/api/login") {
        val request = call.receive<LoginRequest>()

        try {
            // 1. Получаем данные пользователя из БД
            val userResponse = transaction {
                val userRow = UserTable.selectAll()
                    .where { UserTable.username eq request.username }
                    .singleOrNull() ?: throw Exception("Неверный логин или пароль")

                if (!BCrypt.checkpw(request.password, userRow[UserTable.passwordHash])) {
                    throw Exception("Неверный логин или пароль")
                }

                UserResponse(
                    id = userRow[UserTable.id],
                    email = userRow[UserTable.email],
                    username = userRow[UserTable.username],
                    role = userRow[UserTable.role]
                    // token здесь не передаем (он пока null)
                )
            }

            // 2. Генерируем токен
            val token = jwtService.generateToken(
                userId = userResponse.id.toString(),
                username = userResponse.username
            )

            // 3. Добавляем токен в объект и отправляем
            val responseWithToken = userResponse.copy(token = token)

            call.respond(HttpStatusCode.OK, responseWithToken)

        } catch (e: Exception) {
            call.respondText("Ошибка входа: ${e.message}", status = HttpStatusCode.Unauthorized)
        }
    }
}