package com.example.backend.routes

import com.example.backend.DTO.*
import com.example.backend.models.*
import com.example.backend.services.JwtService
import com.example.backend.services.RedisEvents
import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import org.jetbrains.exposed.sql.*
import org.jetbrains.exposed.sql.transactions.transaction
import java.time.Instant
import io.ktor.server.auth.jwt.*
import io.ktor.server.websocket.webSocket
import io.ktor.websocket.CloseReason
import io.ktor.websocket.Frame
import io.ktor.websocket.close
import kotlinx.coroutines.channels.consumeEach

fun Route.friendshipsRoutes(
    redisEvents: RedisEvents,
) {

    get("/api/users/search") {
        val query = call.request.queryParameters["q"]?.trim().orEmpty()
        val currentUserId = call.userId()

        if (query.length < 2) {
            return@get call.respond(HttpStatusCode.BadRequest, "Минимум 2 символа")
        }

        val results = transaction {
            UserTable.selectAll()
                .where {
                    ((UserTable.username like "%$query%") or
                            (UserTable.email like "%$query%")) and
                            (UserTable.id neq currentUserId)
                }
                .limit(20)
                .map { row ->
                    val otherId = row[UserTable.id]
                    val relation = findRelation(currentUserId, otherId)
                    SearchUserDto(
                        id = otherId,
                        username = row[UserTable.username],
                        email = row[UserTable.email],
                        relation = relation
                    )
                }
        }
        call.respond(HttpStatusCode.OK, results)
    }

    post("/api/friends/request") {
        val req = call.receive<FriendRequestDto>()
        val currentUserId = call.userId()

        if (req.addresseeId == currentUserId) {
            return@post call.respondText("Нельзя добавить себя", status = HttpStatusCode.BadRequest)
        }

        try {
            val result = transaction {
                val target = UserTable.selectAll()
                    .where { UserTable.id eq req.addresseeId }
                    .singleOrNull()
                    ?: throw Exception("Пользователь не найден")

                val existing = FriendshipTable.selectAll()
                    .where {
                        ((FriendshipTable.requesterId eq currentUserId) and
                                (FriendshipTable.addresseeId eq req.addresseeId)) or
                                ((FriendshipTable.requesterId eq req.addresseeId) and
                                        (FriendshipTable.addresseeId eq currentUserId))
                    }
                    .singleOrNull()

                when {
                    existing == null -> {
                        FriendshipTable.insert {
                            it[requesterId] = currentUserId
                            it[addresseeId] = req.addresseeId
                            it[status] = FriendshipStatus.PENDING
                            it[createdAt] = Instant.now()
                        }
                        "Запрос отправлен"
                    }
                    existing[FriendshipTable.status] == FriendshipStatus.ACCEPTED ->
                        throw Exception("Вы уже друзья")
                    existing[FriendshipTable.status] == FriendshipStatus.PENDING -> {
                        if (existing[FriendshipTable.requesterId] == currentUserId)
                            throw Exception("Запрос уже отправлен")
                        else {
                            FriendshipTable.update({ FriendshipTable.id eq existing[FriendshipTable.id] }) {
                                it[status] = FriendshipStatus.ACCEPTED
                            }
                            "Встречный запрос принят — теперь вы друзья"
                        }
                    }
                    else -> {
                        FriendshipTable.update({ FriendshipTable.id eq existing[FriendshipTable.id] }) {
                            it[requesterId] = currentUserId
                            it[addresseeId] = req.addresseeId
                            it[status] = FriendshipStatus.PENDING
                            it[createdAt] = Instant.now()
                        }
                        "Запрос отправлен повторно"
                    }
                }
            }
            redisEvents.publishFriendship(
                toUserId = req.addresseeId,
                fromUserId = currentUserId,
                event = "FRIEND_REQUEST"
            )
            call.respondText(result, status = HttpStatusCode.OK)
        } catch (e: Exception) {
            call.respondText(e.message ?: "Ошибка", status = HttpStatusCode.Conflict)
        }
        get("/api/friends") {
            val currentUserId = call.userId()
            val friends = transaction {
                FriendshipTable.selectAll()
                    .where { FriendshipTable.status eq FriendshipStatus.ACCEPTED }
                    .filter { it[FriendshipTable.requesterId] == currentUserId || it[FriendshipTable.addresseeId] == currentUserId }
                    .mapNotNull { row ->
                        val friendId = if (row[FriendshipTable.requesterId] == currentUserId)
                            row[FriendshipTable.addresseeId] else row[FriendshipTable.requesterId]
                        UserTable.selectAll().where { UserTable.id eq friendId }.singleOrNull()?.let { u ->
                            FriendDto(u[UserTable.id], u[UserTable.username], u[UserTable.email])
                        }
                    }
            }
            call.respond(HttpStatusCode.OK, friends)
        }

        get("/api/friends/requests") {
            val currentUserId = call.userId()
            val (incoming, outgoing) = transaction {
                val rows = FriendshipTable.selectAll()
                    .where { FriendshipTable.status eq FriendshipStatus.PENDING }

                val inc = rows.filter { it[FriendshipTable.addresseeId] == currentUserId }.mapNotNull { row ->
                    val fromId = row[FriendshipTable.requesterId]
                    UserTable.selectAll().where { UserTable.id eq fromId }.singleOrNull()?.let { u ->
                        FriendRequestItemDto(
                            requestId = row[FriendshipTable.id],
                            user = FriendDto(u[UserTable.id], u[UserTable.username], u[UserTable.email]),
                            createdAt = row[FriendshipTable.createdAt].toString()
                        )
                    }
                }
                val out = rows.filter { it[FriendshipTable.requesterId] == currentUserId }.mapNotNull { row ->
                    val toId = row[FriendshipTable.addresseeId]
                    UserTable.selectAll().where { UserTable.id eq toId }.singleOrNull()?.let { u ->
                        FriendRequestItemDto(
                            requestId = row[FriendshipTable.id],
                            user = FriendDto(u[UserTable.id], u[UserTable.username], u[UserTable.email]),
                            createdAt = row[FriendshipTable.createdAt].toString()
                        )
                    }
                }
                inc to out
            }
            call.respond(HttpStatusCode.OK, mapOf("incoming" to incoming, "outgoing" to outgoing))
        }

        post("/api/friends/respond") {
            val req = call.receive<RespondRequest>()
            val currentUserId = call.userId()

            try {
                var requesterId: Int = 0 //костыль. Хз как исправить
                transaction {
                    val row = FriendshipTable.selectAll()
                        .where { FriendshipTable.id eq req.requestId }
                        .singleOrNull() ?: throw Exception("Запрос не найден")
                    requesterId = row[FriendshipTable.requesterId]
                    if (row[FriendshipTable.addresseeId] != currentUserId)
                        throw Exception("Это не ваш запрос")
                    if (row[FriendshipTable.status] != FriendshipStatus.PENDING)
                        throw Exception("Запрос уже обработан")

                    FriendshipTable.update({ FriendshipTable.id eq req.requestId }) {
                        it[status] = if (req.accept) FriendshipStatus.ACCEPTED else FriendshipStatus.DECLINED
                    }
                }
                redisEvents.publishFriendship(
                    toUserId = requesterId,
                    fromUserId = currentUserId,
                    event = if (req.accept) "FRIEND_ACCEPTED" else "FRIEND_DECLINED"
                )
                call.respondText("OK", status = HttpStatusCode.OK)
            } catch (e: Exception) {
                call.respondText(e.message ?: "Ошибка", status = HttpStatusCode.BadRequest)
            }
        }
    }
}
fun ApplicationCall.userId(): Int =
    principal<JWTPrincipal>()!!.payload.getClaim("userId").asString().toInt()

fun findRelation(currentId: Int, otherId: Int): String =
    transaction {
        val row = FriendshipTable.selectAll()
            .where {
                ((FriendshipTable.requesterId eq currentId) and (FriendshipTable.addresseeId eq otherId)) or
                        ((FriendshipTable.requesterId eq otherId) and (FriendshipTable.addresseeId eq currentId))
            }
            .singleOrNull()
            ?: return@transaction "NONE"

        when (row[FriendshipTable.status]) {
            FriendshipStatus.ACCEPTED -> "FRIEND"
            FriendshipStatus.PENDING ->
                if (row[FriendshipTable.requesterId] == currentId) "PENDING_OUT" else "PENDING_IN"
            FriendshipStatus.DECLINED -> "NONE"
        }
    }
fun Route.friendsWsRoutes(
    jwtService: JwtService,
    redisEvents: RedisEvents,
) {
    webSocket("/ws/friends") {
        // 1. Токен
        val token = call.request.queryParameters["token"]
        if (token.isNullOrBlank()) {
            close(CloseReason(CloseReason.Codes.VIOLATED_POLICY, "No token"))
            return@webSocket
        }

        val userIdStr = jwtService.verifyAccessToken(token)
        val userId = userIdStr?.toIntOrNull() ?: run {
            close(CloseReason(CloseReason.Codes.VIOLATED_POLICY, "Invalid token"))
            return@webSocket
        }

        // 2. Подписка на личный канал дружбы
        val unsubscribe = redisEvents.subscribeFriends(userId, this) { message ->
            send(Frame.Text(message))
        }

        // 3. Входящие (можно не обрабатывать, но consumeEach должен быть)
        try {
            incoming.consumeEach { /* клиент сюда ничего не шлёт */ }
        } finally {
            unsubscribe()
        }
    }
}
