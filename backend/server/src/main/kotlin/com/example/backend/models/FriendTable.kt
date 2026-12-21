package com.example.backend.models

import org.jetbrains.exposed.sql.ReferenceOption
import org.jetbrains.exposed.sql.Table
import org.jetbrains.exposed.sql.javatime.datetime

object FriendTable: Table("friends") {
    val id=integer("id").autoIncrement()
    val userId=integer("user_id").references(UserTable.id,onDelete=ReferenceOption.CASCADE)
    val friendId=integer("friend_id").references(UserTable.id,onDelete=ReferenceOption.CASCADE)
    override val primaryKey=PrimaryKey(id)
}

