package com.example.backend.database

import com.mongodb.kotlin.client.coroutine.MongoClient
import io.github.cdimascio.dotenv.dotenv
import org.bson.Document

object MongoDb {
    private val config = dotenv { ignoreIfMissing = true }
    private fun value(key: String): String? = System.getenv(key) ?: config[key]
    private val client = MongoClient.create(value("MONGO_CONNECTION_STRING") ?: value("MONGO_CONNETCION_STRING") ?: error("MONGO_CONNECTION_STRING is not configured"))
    private val database = client.getDatabase(value("MONGO_DATABASE_NAME") ?: error("MONGO_DATABASE_NAME is not configured"))
    val cardCollection = database.getCollection<Document>("Cards")
}
