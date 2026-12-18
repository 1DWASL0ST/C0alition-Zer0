package com.example.backend.routes

import com.example.backend.DTO.*
import com.example.backend.models.*
import com.example.backend.services.JwtService
import com.example.backend.services.RedisEvents
import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import io.ktor.server.websocket.*
import io.ktor.websocket.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.channels.consumeEach
import org.jetbrains.exposed.sql.*
import org.jetbrains.exposed.sql.transactions.transaction
import java.time.Instant

private class FriendshipRouteException(
    val httpStatus: HttpStatusCode,
    message: String
) : RuntimeException(message)

private data class FriendshipRequestResult(
    val message: String,
    val accepted: Boolean
)

fun Route.friendshipsRoutes(
    redisEvents: RedisEvents
) {
    get("/api/users/search") {
        val currentUserId = call.userIdOrNull()
            ?: return@get call.respond(HttpStatusCode.Unauthorized)

        val query = call.request.queryParameters["q"]
            ?.trim()
            .orEmpty()

        if (query.length < 2) {
            return@get call.respondText(
                "Минимум 2 символа",
                status = HttpStatusCode.BadRequest
            )
        }

        val results = transaction {
            UserTable.selectAll()
                .where {
                    (
                            (UserTable.username like "%$query%") or
                                    (UserTable.email like "%$query%")
                            ) and (UserTable.id neq currentUserId)
                }
                .limit(20)
                .map { row ->
                    val otherId = row[UserTable.id]

                    SearchUserDto(
                        id = otherId,
                        username = row[UserTable.username],
                        email = row[UserTable.email],
                        relation = findRelationInTransaction(
                            currentUserId,
                            otherId
                        )
                    )
                }
        }

        call.respond(HttpStatusCode.OK, results)
    }

    post("/api/friends/request") {
        val currentUserId = call.userIdOrNull()
            ?: return@post call.respond(HttpStatusCode.Unauthorized)

        val req = call.receive<FriendRequestDto>()

        if (req.addresseeId == currentUserId) {
            return@post call.respondText(
                "Нельзя добавить себя",
                status = HttpStatusCode.BadRequest
            )
        }

        val result = try {
            transaction {
                val targetExists = UserTable.selectAll()
                    .where {
                        UserTable.id eq req.addresseeId
                    }
                    .limit(1)
                    .any()

                if (!targetExists) {
                    throw FriendshipRouteException(
                        HttpStatusCode.NotFound,
                        "Пользователь не найден"
                    )
                }

                val existing = FriendshipTable.selectAll()
                    .where {
                        (
                                (FriendshipTable.requesterId eq currentUserId) and
                                        (FriendshipTable.addresseeId eq req.addresseeId)
                                ) or (
                                (FriendshipTable.requesterId eq req.addresseeId) and
                                        (FriendshipTable.addresseeId eq currentUserId)
                                )
                    }
                    .forUpdate()
                    .singleOrNull()

                if (existing == null) {
                    FriendshipTable.insert {
                        it[requesterId] = currentUserId
                        it[addresseeId] = req.addresseeId
                        it[status] = FriendshipStatus.PENDING
                        it[createdAt] = Instant.now()
                    }

                    FriendshipRequestResult(
                        message = "Запрос отправлен",
                        accepted = false
                    )
                } else {
                    when (existing[FriendshipTable.status]) {
                        FriendshipStatus.ACCEPTED -> {
                            FriendshipRequestResult(
                                message = "Вы уже друзья",
                                accepted = true
                            )
                        }

                        FriendshipStatus.PENDING -> {
                            if (
                                existing[FriendshipTable.requesterId] ==
                                currentUserId
                            ) {
                                throw FriendshipRouteException(
                                    HttpStatusCode.Conflict,
                                    "Запрос уже отправлен"
                                )
                            }

                            FriendshipTable.update({
                                FriendshipTable.id eq
                                        existing[FriendshipTable.id]
                            }) {
                                it[status] = FriendshipStatus.ACCEPTED
                            }

                            FriendshipRequestResult(
                                message = "Встречный запрос принят — теперь вы друзья",
                                accepted = true
                            )
                        }

                        FriendshipStatus.DECLINED -> {
                            FriendshipTable.update({
                                FriendshipTable.id eq
                                        existing[FriendshipTable.id]
                            }) {
                                it[requesterId] = currentUserId
                                it[addresseeId] = req.addresseeId
                                it[status] = FriendshipStatus.PENDING
                                it[createdAt] = Instant.now()
                            }

                            FriendshipRequestResult(
                                message = "Запрос отправлен повторно",
                                accepted = false
                            )
                        }
                    }
                }
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: FriendshipRouteException) {
            return@post call.respondText(
                e.message ?: "Ошибка",
                status = e.httpStatus
            )
        } catch (e: Exception) {
            call.application.log.error(
                "Ошибка отправки заявки: " +
                        "$currentUserId -> ${req.addresseeId}",
                e
            )

            return@post call.respondText(
                "Не удалось отправить заявку",
                status = HttpStatusCode.InternalServerError
            )
        }

        call.publishFriendshipSafely(
            redisEvents = redisEvents,
            toUserId = req.addresseeId,
            fromUserId = currentUserId,
            event = if (result.accepted) {
                "FRIEND_ACCEPTED"
            } else {
                "FRIEND_REQUEST"
            }
        )

        call.publishFriendshipSafely(
            redisEvents = redisEvents,
            toUserId = currentUserId,
            fromUserId = currentUserId,
            event = if (result.accepted) {
                "FRIEND_ACCEPTED"
            } else {
                "FRIEND_REQUEST_SENT"
            }
        )

        call.respondText(
            result.message,
            status = HttpStatusCode.OK
        )
    }

    get("/api/friends/requests") {
        val currentUserId = call.userIdOrNull()
            ?: return@get call.respond(HttpStatusCode.Unauthorized)

        val (incoming, outgoing) = transaction {
            val rows = FriendshipTable.selectAll()
                .where {
                    (FriendshipTable.status eq FriendshipStatus.PENDING) and
                            (
                                    (FriendshipTable.addresseeId eq currentUserId) or
                                            (FriendshipTable.requesterId eq currentUserId)
                                    )
                }
                .orderBy(
                    FriendshipTable.createdAt to SortOrder.DESC
                )
                .toList()

            val participantIds = rows.flatMap { row ->
                listOf(
                    row[FriendshipTable.requesterId],
                    row[FriendshipTable.addresseeId]
                )
            }.distinct()

            val users: Map<Int, FriendDto> =
                if (participantIds.isEmpty()) {
                    emptyMap()
                } else {
                    UserTable.selectAll()
                        .where {
                            UserTable.id inList participantIds
                        }
                        .associate { row ->
                            row[UserTable.id] to FriendDto(
                                id = row[UserTable.id],
                                username = row[UserTable.username],
                                email = row[UserTable.email]
                            )
                        }
                }

            val incomingRequests = rows
                .filter {
                    it[FriendshipTable.addresseeId] == currentUserId
                }
                .mapNotNull { row ->
                    val user = users[
                        row[FriendshipTable.requesterId]
                    ] ?: return@mapNotNull null

                    FriendRequestItemDto(
                        requestId = row[FriendshipTable.id],
                        user = user,
                        createdAt = row[
                            FriendshipTable.createdAt
                        ].toString()
                    )
                }

            val outgoingRequests = rows
                .filter {
                    it[FriendshipTable.requesterId] == currentUserId
                }
                .mapNotNull { row ->
                    val user = users[
                        row[FriendshipTable.addresseeId]
                    ] ?: return@mapNotNull null

                    FriendRequestItemDto(
                        requestId = row[FriendshipTable.id],
                        user = user,
                        createdAt = row[
                            FriendshipTable.createdAt
                        ].toString()
                    )
                }

            incomingRequests to outgoingRequests
        }

        call.respond(
            HttpStatusCode.OK,
            mapOf(
                "incoming" to incoming,
                "outgoing" to outgoing
            )
        )
    }

    post("/api/friends/respond") {
        val currentUserId = call.userIdOrNull()
            ?: return@post call.respond(HttpStatusCode.Unauthorized)

        val req = call.receive<RespondRequest>()

        val requesterId = try {
            transaction {
                val request = FriendshipTable.selectAll()
                    .where {
                        FriendshipTable.id eq req.requestId
                    }
                    .forUpdate()
                    .singleOrNull()
                    ?: throw FriendshipRouteException(
                        HttpStatusCode.NotFound,
                        "Запрос не найден"
                    )

                val fromId = request[FriendshipTable.requesterId]
                val toId = request[FriendshipTable.addresseeId]
                val currentStatus = request[FriendshipTable.status]

                if (toId != currentUserId) {
                    throw FriendshipRouteException(
                        HttpStatusCode.Forbidden,
                        "Это не ваш запрос"
                    )
                }

                if (fromId == toId) {
                    throw FriendshipRouteException(
                        HttpStatusCode.Conflict,
                        "Некорректный запрос дружбы"
                    )
                }

                val desiredStatus = if (req.accept) {
                    FriendshipStatus.ACCEPTED
                } else {
                    FriendshipStatus.DECLINED
                }

                if (currentStatus == FriendshipStatus.PENDING) {
                    FriendshipTable.update({
                        FriendshipTable.id eq req.requestId
                    }) {
                        it[status] = desiredStatus
                    }
                } else if (currentStatus != desiredStatus) {
                    throw FriendshipRouteException(
                        HttpStatusCode.Conflict,
                        "Запрос уже обработан"
                    )
                }

                fromId
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: FriendshipRouteException) {
            return@post call.respondText(
                e.message ?: "Ошибка обработки заявки",
                status = e.httpStatus
            )
        } catch (e: Exception) {
            call.application.log.error(
                "Ошибка обработки заявки ${req.requestId}",
                e
            )

            return@post call.respondText(
                "Не удалось обработать заявку",
                status = HttpStatusCode.InternalServerError
            )
        }

        val event = if (req.accept) {
            "FRIEND_ACCEPTED"
        } else {
            "FRIEND_DECLINED"
        }

        call.publishFriendshipSafely(
            redisEvents = redisEvents,
            toUserId = requesterId,
            fromUserId = currentUserId,
            event = event
        )

        call.publishFriendshipSafely(
            redisEvents = redisEvents,
            toUserId = currentUserId,
            fromUserId = currentUserId,
            event = event
        )

        call.respondText(
            "OK",
            status = HttpStatusCode.OK
        )
    }
}

fun ApplicationCall.userIdOrNull(): Int? =
    principal<JWTPrincipal>()
        ?.payload
        ?.getClaim("userId")
        ?.asString()
        ?.toIntOrNull()

fun ApplicationCall.userId(): Int =
    userIdOrNull()
        ?: throw IllegalStateException(
            "Отсутствует корректный JWT userId"
        )

private fun findRelationInTransaction(
    currentId: Int,
    otherId: Int
): String {
    val row = FriendshipTable.selectAll()
        .where {
            (
                    (FriendshipTable.requesterId eq currentId) and
                            (FriendshipTable.addresseeId eq otherId)
                    ) or (
                    (FriendshipTable.requesterId eq otherId) and
                            (FriendshipTable.addresseeId eq currentId)
                    )
        }
        .singleOrNull()
        ?: return "NONE"

    return when (row[FriendshipTable.status]) {
        FriendshipStatus.ACCEPTED -> "FRIEND"

        FriendshipStatus.PENDING -> {
            if (row[FriendshipTable.requesterId] == currentId) {
                "PENDING_OUT"
            } else {
                "PENDING_IN"
            }
        }

        FriendshipStatus.DECLINED -> "NONE"
    }
}

fun findRelation(
    currentId: Int,
    otherId: Int
): String = transaction {
    findRelationInTransaction(
        currentId,
        otherId
    )
}

private suspend fun ApplicationCall.publishFriendshipSafely(
    redisEvents: RedisEvents,
    toUserId: Int,
    fromUserId: Int,
    event: String
) {
    try {
        redisEvents.publishFriendship(
            toUserId = toUserId,
            fromUserId = fromUserId,
            event = event
        )
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        application.log.error(
            "Не удалось отправить событие дружбы: " +
                    "event=$event, toUserId=$toUserId",
            e
        )
    }
}

fun Route.friendsWsRoutes(
    jwtService: JwtService,
    redisEvents: RedisEvents
) {
    webSocket("/ws/friends") {
        val token = call.request.queryParameters["token"]

        if (token.isNullOrBlank()) {
            close(
                CloseReason(
                    CloseReason.Codes.VIOLATED_POLICY,
                    "No token"
                )
            )
            return@webSocket
        }

        val userId = jwtService.verifyAccessToken(token)
            ?.toIntOrNull()

        if (userId == null) {
            close(
                CloseReason(
                    CloseReason.Codes.VIOLATED_POLICY,
                    "Invalid token"
                )
            )
            return@webSocket
        }

        val unsubscribe = redisEvents.subscribeFriends(
            userId,
            this
        ) { message ->
            send(Frame.Text(message))
        }

        try {
            incoming.consumeEach {
                // Входящие сообщения клиента не используются.
            }
        } finally {
            unsubscribe()
        }
    }
}