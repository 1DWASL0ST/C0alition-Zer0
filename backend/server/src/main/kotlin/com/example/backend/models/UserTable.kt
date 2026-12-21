package com.example.backend.models

import org.jetbrains.exposed.sql.ReferenceOption
import org.jetbrains.exposed.sql.Table
import org.jetbrains.exposed.sql.javatime.datetime

object UserTable: Table("users") {
    val id=integer("id").autoIncrement()
    val email=varchar("email",255).uniqueIndex()
    val username=varchar("username",50).uniqueIndex()
    val passwordHash=varchar("password_hash",255)
    val role=varchar("role",20).default("USER")
    override val primaryKey=PrimaryKey(id)
}

