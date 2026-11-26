package com.example.backend.routes

import com.example.backend.models.FriendTable
import com.example.backend.models.UserTable
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import org.jetbrains.exposed.sql.innerJoin
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.transaction

fun Route.friendsRoutes() {
    authenticate("auth-jwt") {
        get("/api/friends") {
            // 1. Получаем userId из токена
            val principal = call.principal<JWTPrincipal>()
            val userId = principal?.payload?.getClaim("userId")?.asInt()
                ?: return@get call.respond(HttpStatusCode.Unauthorized)

            // 2. Ищем друзей
            val friends = transaction {
                // Явно указываем Exposed, как соединять таблицы по foreign key
                (FriendTable innerJoin UserTable)
                    .selectAll()
                    // Ищем записи, где текущий юзер — это тот, кто добавил друга (user_id)
                    .where { FriendTable.userId eq userId }
                    .map {
                        mapOf(
                            // ВАЖНО: Берем данные из UserTable, так как innerJoin подтянул их
                            "id" to it[UserTable.id],
                            "username" to it[UserTable.username],
                            "email" to it[UserTable.email]
                        )
                    }
            }

            // 3. Отдаем результат (даже если пустой массив)
            call.respond(friends)
        }
    }
}