package com.example.backend.models

import org.jetbrains.exposed.sql.Table
import org.jetbrains.exposed.sql.javatime.timestamp

enum class FriendshipStatus { PENDING, ACCEPTED, DECLINED }

object FriendshipTable : Table("friendships") {
    val id = integer("id").autoIncrement()
    val requesterId = integer("requester_id").references(UserTable.id)
    val addresseeId = integer("addressee_id").references(UserTable.id)
    val status = enumerationByName("status", 20, FriendshipStatus::class)
    val createdAt = timestamp("created_at")

    override val primaryKey = PrimaryKey(id)

    init {
        // Одна пара пользователей — одна запись
        uniqueIndex(requesterId, addresseeId)
    }
}