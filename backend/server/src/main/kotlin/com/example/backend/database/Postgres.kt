package com.example.backend.database

import com.example.backend.models.UserTable
import org.jetbrains.exposed.sql.Database
import org.jetbrains.exposed.sql.SchemaUtils
import org.jetbrains.exposed.sql.transactions.transaction

object Postgres {
    fun init() {
        Database.connect(System.getenv("DB_URL") ?: error("DB_URL is not configured"), user = System.getenv("DB_USER") ?: error("DB_USER is not configured"), password = System.getenv("DB_PASSWORD") ?: error("DB_PASSWORD is not configured"))
        transaction { SchemaUtils.create(UserTable) }
    }
}
