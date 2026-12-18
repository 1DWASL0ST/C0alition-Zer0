package com.example.backend.routes

import com.example.backend.DTO.FriendResponse
import com.example.backend.models.FriendshipStatus
import com.example.backend.models.FriendshipTable
import com.example.backend.models.UserTable
import io.ktor.http.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import org.jetbrains.exposed.sql.*
import org.jetbrains.exposed.sql.transactions.transaction

fun Route.friendsRoutes() {
    get("/api/friends") {
        val currentUserId = call.userIdOrNull()
            ?: return@get call.respond(
                HttpStatusCode.Unauthorized
            )

        val friends: List<FriendResponse> = transaction {
            val acceptedRequests = FriendshipTable.selectAll()
                .where {
                    (FriendshipTable.status eq FriendshipStatus.ACCEPTED) and
                            (
                                    (FriendshipTable.requesterId eq currentUserId) or
                                            (FriendshipTable.addresseeId eq currentUserId)
                                    )
                }
                .toList()

            val friendIds = acceptedRequests
                .map { request ->
                    val requesterId =
                        request[FriendshipTable.requesterId]

                    val addresseeId =
                        request[FriendshipTable.addresseeId]

                    if (requesterId == currentUserId) {
                        addresseeId
                    } else {
                        requesterId
                    }
                }
                .distinct()

            if (friendIds.isEmpty()) {
                emptyList()
            } else {
                UserTable.selectAll()
                    .where {
                        UserTable.id inList friendIds
                    }
                    .orderBy(
                        UserTable.username to SortOrder.ASC
                    )
                    .map { user ->
                        FriendResponse(
                            id = user[UserTable.id],
                            username = user[UserTable.username],
                            email = user[UserTable.email]
                        )
                    }
            }
        }

        call.respond(
            HttpStatusCode.OK,
            friends
        )
    }
}