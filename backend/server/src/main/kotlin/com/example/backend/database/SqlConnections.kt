package com.example.backend.database

import java.sql.Connection
import java.sql.DriverManager

class SqlConnections {
    fun open(): Connection = DriverManager.getConnection(
        System.getenv("DB_URL") ?: error("DB_URL is not configured"),
        System.getenv("DB_USER") ?: error("DB_USER is not configured"),
        System.getenv("DB_PASSWORD") ?: error("DB_PASSWORD is not configured")
    )
}
