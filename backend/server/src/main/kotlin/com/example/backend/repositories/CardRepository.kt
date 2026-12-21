package com.example.backend.repositories

import com.example.backend.database.MongoDb
import com.example.backend.models.Card
import kotlinx.coroutines.flow.toList
import kotlinx.serialization.json.Json
import kotlinx.serialization.encodeToString
import org.bson.Document

class CardRepository {
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
    suspend fun list(): List<Card> = MongoDb.cardCollection.find().toList().map { json.decodeFromString<Card>(it.toJson()) }
    suspend fun create(card: Card) {
        val doc = Document.parse(json.encodeToString(card))
        doc["_id"] = card.id
        MongoDb.cardCollection.insertOne(doc)
    }
    suspend fun delete(id: String): Boolean = MongoDb.cardCollection.deleteOne(Document("id", id)).deletedCount>0
}
