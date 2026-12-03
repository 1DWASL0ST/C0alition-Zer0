package com.example.backend.routes

import com.example.backend.models.FriendTable
import com.example.backend.models.UserTable
import io.ktor.http.HttpStatusCode
import com.example.backend.DTO.FriendResponse
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.transaction

fun Route.friendsRoutes() {
    authenticate("auth-jwt") {
        get("/api/friends") {
            val principal = call.principal<JWTPrincipal>()

            val userIdStr = principal?.payload?.getClaim("userId")?.asString()
            val userId = userIdStr?.toIntOrNull()
                ?: return@get call.respond(HttpStatusCode.Unauthorized)

            val friends = transaction {
                // 1. Получаем ID всех друзей из FriendTable
                val friendIds = FriendTable.selectAll()
                    .where { FriendTable.userId eq userId }
                    .map { it[FriendTable.friendId] }

                // 2. Если друзей нет, возвращаем пустой список
                if (friendIds.isEmpty()) {
                    return@transaction emptyList<Map<String, Any>>()
                }

                // 3. Достаем данные этих друзей из UserTable
                UserTable.selectAll()
                    .where { UserTable.id inList friendIds }
                    .map {
                        FriendResponse(
                            id = it[UserTable.id],
                            username = it[UserTable.username],
                            email = it[UserTable.email]
                        )
                    }
            }

            call.respond(friends)
        }
    }
}