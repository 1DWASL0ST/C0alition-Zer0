package com.example.backend.models

import org.jetbrains.exposed.sql.ReferenceOption
import org.jetbrains.exposed.sql.Table
import org.jetbrains.exposed.sql.javatime.datetime

object ChatMessagesTable: Table("chat_messages") {
    val id=integer("id").autoIncrement()
    val senderId=integer("sender_id")
    val receiverId=integer("receiver_id").nullable()
    val text=text("text")
    val createdAt=datetime("created_at")
    override val primaryKey=PrimaryKey(id)
}
